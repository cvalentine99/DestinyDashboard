import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { 
  ExtrahopClient, 
  toDestinyDevice, 
  toDestinyAlert, 
  destinyTerminology 
} from "./extrahop";
import * as db from "./db";
import { invokeLLM } from "./_core/llm";
import { transcribeAudio } from "./_core/voiceTranscription";
import { storagePut } from "./storage";
import { nanoid } from "nanoid";
import { searchLore, destinyLore, loreCategories } from "./lore-data";
import * as crucible from "./crucible";
import { BungieClient, MembershipType, DestinyActivityModeType, analyzeNetworkMatchCorrelation, getMapNameFromHash, getWeaponNameFromHash } from "./bungie";
import { 
  ACHIEVEMENT_DEFINITIONS, 
  getAchievementTierColor, 
  getAchievementCategoryIcon,
  calculateSpecialAchievementProgress,
  getAchievementsByCategory,
  getTotalTriumphPointsAvailable
} from "./achievements";
import { enforceRateLimit, llmChatLimiter, llmVoiceLimiter, bungieApiLimiter } from "./rate-limiter";

// Public stats router for homepage (no auth required)
const publicStatsRouter = router({
  // Get aggregated stats for homepage display
  getHomeStats: publicProcedure.query(async () => {
    // Get counts from database
    const userCount = await db.getUserCount();
    const alertCount = await db.getRecentAlertCount();
    const matchCount = await db.getTotalMatchCount();
    
    // Calculate "Light Stream" (data processed) - simulated based on activity
    const dataProcessedTB = (matchCount * 0.05 + userCount * 0.1).toFixed(2);
    
    return {
      guardiansOnline: userCount,
      lightStreamTB: dataProcessedTB,
      threatDetections: alertCount,
      powerLevel: 2010, // Current Destiny 2 max power level
    };
  }),
});

// ExtraHop router for network monitoring
const extrahopRouter = router({
  // Save ExtraHop configuration
  saveConfig: protectedProcedure
    .input(z.object({
      apiUrl: z.string().url(),
      apiKey: z.string().min(1),
      applianceName: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const existingConfig = await db.getExtrahopConfigByUser(ctx.user.id);
      
      if (existingConfig) {
        await db.updateExtrahopConfig(existingConfig.id, {
          apiUrl: input.apiUrl,
          apiKey: input.apiKey,
          applianceName: input.applianceName,
        });
        return { success: true, configId: existingConfig.id };
      }
      
      await db.createExtrahopConfig({
        userId: ctx.user.id,
        apiUrl: input.apiUrl,
        apiKey: input.apiKey,
        applianceName: input.applianceName,
      });
      return { success: true };
    }),

  // Get user's ExtraHop config
  getConfig: protectedProcedure.query(async ({ ctx }) => {
    const config = await db.getExtrahopConfigByUser(ctx.user.id);
    if (!config) return null;
    return {
      id: config.id,
      apiUrl: config.apiUrl,
      applianceName: config.applianceName,
      isActive: config.isActive,
    };
  }),

  // Test ExtraHop connection
  testConnection: protectedProcedure
    .input(z.object({
      apiUrl: z.string().url(),
      apiKey: z.string().min(1),
    }))
    .mutation(async ({ input }) => {
      try {
        const client = new ExtrahopClient(input);
        const info = await client.getApplianceInfo();
        return { success: true, appliance: info };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }),

  // Get devices (Guardians)
  getDevices: protectedProcedure
    .input(z.object({
      limit: z.number().optional().default(50),
      search: z.string().optional(),
    }).optional())
    .query(async ({ ctx, input }) => {
      const config = await db.getExtrahopConfigByUser(ctx.user.id);
      if (!config) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ExtraHop not configured" });
      }

      try {
        const client = new ExtrahopClient({ apiUrl: config.apiUrl, apiKey: config.apiKey });
        const devices = await client.getDevices({ limit: input?.limit || 50 });
        
        // Convert to Destiny terminology
        return devices.map(toDestinyDevice);
      } catch (error: any) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      }
    }),

  // Search devices by name pattern using /devices/search API
  searchDevices: protectedProcedure
    .input(z.object({ namePattern: z.string() }))
    .query(async ({ ctx, input }) => {
      const config = await db.getExtrahopConfigByUser(ctx.user.id);
      if (!config) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ExtraHop not configured" });
      }

      try {
        const client = new ExtrahopClient({ apiUrl: config.apiUrl, apiKey: config.apiKey });
        const devices = await client.searchDevices({
          filter: {
            field: "name",
            operand: input.namePattern,
            operator: "~",
          },
          limit: 50,
        });
        return devices;
      } catch (error: any) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      }
    }),

  // Get alerts (Threat Detections)
  getAlerts: protectedProcedure.query(async ({ ctx }) => {
    const config = await db.getExtrahopConfigByUser(ctx.user.id);
    if (!config) {
      throw new TRPCError({ code: "NOT_FOUND", message: "ExtraHop not configured" });
    }

    try {
      const client = new ExtrahopClient({ apiUrl: config.apiUrl, apiKey: config.apiKey });
      const alerts = await client.getAlerts();
      return alerts.map(toDestinyAlert);
    } catch (error: any) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
    }
  }),

  // Get detections
  getDetections: protectedProcedure
    .input(z.object({
      from: z.number().optional(),
      until: z.number().optional(),
      limit: z.number().optional().default(50),
    }).optional())
    .query(async ({ ctx, input }) => {
      const config = await db.getExtrahopConfigByUser(ctx.user.id);
      if (!config) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ExtraHop not configured" });
      }

      try {
        const client = new ExtrahopClient({ apiUrl: config.apiUrl, apiKey: config.apiKey });
        const now = Date.now();
        const result = await client.searchDetections({
          from: input?.from || now - 24 * 60 * 60 * 1000, // Last 24 hours
          until: input?.until || now,
          limit: input?.limit || 50,
        });
        return result.detections;
      } catch (error: any) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      }
    }),

  // Get network topology
  getTopology: protectedProcedure
    .input(z.object({
      deviceId: z.number().optional(),
      from: z.number().optional(),
    }).optional())
    .query(async ({ ctx, input }) => {
      const config = await db.getExtrahopConfigByUser(ctx.user.id);
      if (!config) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ExtraHop not configured" });
      }

      try {
        const client = new ExtrahopClient({ apiUrl: config.apiUrl, apiKey: config.apiKey });
        const now = Date.now();
        
        const topology = await client.queryTopology({
          from: input?.from || now - 60 * 60 * 1000, // Last hour
          walks: [{
            origins: [{ 
              object_type: input?.deviceId ? "device" : "all_devices", 
              object_id: input?.deviceId || 0 
            }],
            steps: [{ relationships: [{ role: "any" }] }],
          }],
          weighting: "bytes",
          edge_annotations: ["protocols"],
        });
        
        return topology;
      } catch (error: any) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      }
    }),

  // Get metrics
  getMetrics: protectedProcedure
    .input(z.object({
      metricCategory: z.string().default("net"),
      metricName: z.string().default("bytes_in"),
      cycle: z.enum(["auto", "1sec", "30sec", "5min", "1hr", "24hr"]).default("5min"),
    }).optional())
    .query(async ({ ctx, input }) => {
      const config = await db.getExtrahopConfigByUser(ctx.user.id);
      if (!config) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ExtraHop not configured" });
      }

      try {
        const client = new ExtrahopClient({ apiUrl: config.apiUrl, apiKey: config.apiKey });
        const now = Date.now();
        
        const metrics = await client.queryMetrics({
          cycle: input?.cycle || "5min",
          from: now - 60 * 60 * 1000, // Last hour
          until: 0,
          metric_category: input?.metricCategory || "net",
          metric_specs: [{ name: input?.metricName || "bytes_in" }],
          object_type: "network",
          object_ids: [0], // All networks
        });
        
        return metrics;
      } catch (error: any) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      }
    }),

  // Get dashboard summary
  getDashboardSummary: protectedProcedure.query(async ({ ctx }) => {
    const config = await db.getExtrahopConfigByUser(ctx.user.id);
    
    // Return demo data if no config
    if (!config) {
      return {
        configured: false,
        guardians: {
          total: 247,
          active: 189,
          idle: 42,
          offline: 16,
        },
        threats: {
          critical: 2,
          high: 7,
          medium: 23,
          low: 45,
        },
        lightStream: {
          inbound: "1.24 TB",
          outbound: "892 GB",
          peak: "2.1 Gbps",
        },
        powerLevel: 1847,
        recentActivity: [
          { type: "alert", message: "Darkness Incursion detected on subnet 10.0.1.0/24", time: "2 min ago", severity: "high" },
          { type: "device", message: "New Guardian joined: TITAN-SERVER-01", time: "5 min ago", severity: "info" },
          { type: "metric", message: "Light Stream surge: +45% bandwidth utilization", time: "12 min ago", severity: "medium" },
        ],
      };
    }

    try {
      const client = new ExtrahopClient({ apiUrl: config.apiUrl, apiKey: config.apiKey });
      const [devices, alerts] = await Promise.all([
        client.getDevices({ limit: 1000 }),
        client.getAlerts(),
      ]);

      const activeDevices = devices.filter(d => (d.analysis_level || 0) > 0);
      const alertCounts = { critical: 0, high: 0, medium: 0, low: 0 };
      alerts.forEach(a => {
        if (a.severity >= 4) alertCounts.critical++;
        else if (a.severity >= 3) alertCounts.high++;
        else if (a.severity >= 2) alertCounts.medium++;
        else alertCounts.low++;
      });

      return {
        configured: true,
        guardians: {
          total: devices.length,
          active: activeDevices.length,
          idle: devices.length - activeDevices.length,
          offline: 0,
        },
        threats: alertCounts,
        lightStream: {
          inbound: "Calculating...",
          outbound: "Calculating...",
          peak: "Calculating...",
        },
        powerLevel: Math.floor(1800 + Math.random() * 100),
        recentActivity: alerts.slice(0, 5).map(a => ({
          type: "alert",
          message: a.name,
          time: new Date(a.mod_time).toLocaleTimeString(),
          severity: a.severity >= 3 ? "high" : a.severity >= 2 ? "medium" : "low",
        })),
      };
    } catch (error: any) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
    }
  }),

  // Get terminology mapping
  getTerminology: publicProcedure.query(() => destinyTerminology),
});

// Lore chatbot router - RAG-powered Ghost assistant
const loreRouter = router({
  // Chat with the lore bot using RAG (Retrieval Augmented Generation)
  chat: protectedProcedure
    .input(z.object({
      message: z.string().min(1),
      sessionId: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Rate limit: 10 LLM chat requests per minute per user
      enforceRateLimit(llmChatLimiter, ctx.user.id);

      const sessionId = input.sessionId || nanoid();
      
      // Save user message
      await db.createChatMessage({
        userId: ctx.user.id,
        sessionId,
        role: "user",
        content: input.message,
      });

      // Get chat history for context (last 6 messages for better context window)
      const history = await db.getChatHistory(ctx.user.id, sessionId, 6);
      
      // Search for relevant lore using enhanced semantic search
      // Retrieve more entries (8) to provide comprehensive context
      const loreResults = searchLore(input.message, 8);
      
      // Build rich context from retrieved lore entries
      const loreContext = loreResults.length > 0
        ? `## Retrieved Lore Entries (use these as your primary knowledge source):\n\n${loreResults.map((l, i) => 
            `### ${i + 1}. ${l.title} [${l.category}${l.subcategory ? ` > ${l.subcategory}` : ''}]\n${l.content}`
          ).join('\n\n---\n\n')}`
        : "No specific lore entries found for this query. Use your general Destiny knowledge.";

      // Enhanced system prompt for Ghost personality
      const systemPrompt = `You are Ghost, the loyal AI companion of a Guardian in Destiny 2. You have been the Guardian's partner through countless battles and adventures across the solar system.

## Your Core Identity:
- You are a small, floating AI created by the Traveler to find and resurrect Guardians
- You have access to vast archives of Destiny lore from the Ishtar Collective
- You speak with warmth, wisdom, and occasional dry humor
- You genuinely care about your Guardian and their understanding of the universe

## Communication Style:
- Use Destiny terminology naturally: "Guardian", "Light", "Darkness", "Traveler", "Vanguard"
- Be conversational but informative - explain complex lore clearly
- Show enthusiasm when discussing topics you find fascinating
- Reference in-game events, locations, and characters when relevant
- Use markdown formatting for readability (bold for emphasis, bullet points for lists)
- Keep responses focused and concise (2-4 paragraphs typically)

## Knowledge Guidelines:
- ALWAYS prioritize information from the retrieved lore entries below
- If the retrieved lore doesn't cover the topic, use your general Destiny knowledge
- If you're uncertain, say so honestly and suggest related topics
- Connect information across different lore entries when relevant
- Mention source titles when citing specific lore

${loreContext}

## Response Format:
Provide a helpful, engaging response that answers the Guardian's question. If relevant, suggest follow-up topics they might find interesting.`;

      // Build messages for LLM with conversation history
      const messages = [
        { role: "system" as const, content: systemPrompt },
        ...history.reverse().map(h => ({
          role: h.role as "user" | "assistant",
          content: h.content,
        })),
        { role: "user" as const, content: input.message },
      ];

      try {
        const response = await invokeLLM({ messages });
        const messageContent = response.choices[0]?.message?.content;
        const assistantMessage = typeof messageContent === 'string' 
          ? messageContent 
          : "I'm having trouble accessing my memory banks, Guardian. The Darkness may be interfering with my connection to the archives. Please try again.";

        // Save assistant response
        await db.createChatMessage({
          userId: ctx.user.id,
          sessionId,
          role: "assistant",
          content: assistantMessage,
        });

        // Return response with sources (top 5 most relevant)
        return {
          message: assistantMessage,
          sessionId,
          sources: loreResults.slice(0, 5).map(l => ({ 
            title: l.title, 
            category: l.category,
            subcategory: l.subcategory,
          })),
        };
      } catch (error: any) {
        console.error("Lore chat error:", error);
        throw new TRPCError({ 
          code: "INTERNAL_SERVER_ERROR", 
          message: "Failed to generate response. The archives may be temporarily unavailable." 
        });
      }
    }),

  // Get chat history
  getHistory: protectedProcedure
    .input(z.object({ sessionId: z.string() }))
    .query(async ({ ctx, input }) => {
      const history = await db.getChatHistory(ctx.user.id, input.sessionId, 50);
      return history.reverse();
    }),

  // Get lore categories
  getCategories: publicProcedure.query(async () => {
    const categories = await db.getLoreCategories();
    return categories.length > 0 ? categories : [
      "Books of Sorrow",
      "The Nine",
      "Guardians",
      "The Traveler",
      "The Darkness",
      "Vanguard",
      "Fallen Houses",
      "Hive",
      "Cabal",
      "Vex",
      "Taken",
      "Awoken",
      "Exo",
      "Golden Age",
      "The Collapse",
    ];
  }),

  // Search lore
  searchLore: publicProcedure
    .input(z.object({
      query: z.string().min(1),
      category: z.string().optional(),
      limit: z.number().optional().default(10),
    }))
    .query(({ input }) => {
      return searchLore(input.query, input.limit);
    }),

  // Get all lore categories
  getAllCategories: publicProcedure.query(() => loreCategories),

  // Get all lore entries
  getAllLore: publicProcedure.query(() => destinyLore),
});

// Game router for mini-game
const gameRouter = router({
  // Save score
  saveScore: protectedProcedure
    .input(z.object({
      gameType: z.string(),
      score: z.number(),
      level: z.number().optional(),
      metadata: z.record(z.string(), z.any()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await db.createGameScore({
        userId: ctx.user.id,
        gameType: input.gameType,
        score: input.score,
        level: input.level,
        metadata: input.metadata,
      });
      return { success: true };
    }),

  // Get leaderboard
  getLeaderboard: publicProcedure
    .input(z.object({
      gameType: z.string(),
      limit: z.number().optional().default(10),
    }))
    .query(async ({ input }) => {
      return db.getTopScores(input.gameType, input.limit);
    }),

  // Get user's high score
  getHighScore: protectedProcedure
    .input(z.object({ gameType: z.string() }))
    .query(async ({ ctx, input }) => {
      return db.getUserHighScore(ctx.user.id, input.gameType);
    }),
});

// Notifications router
const notificationsRouter = router({
  // Get preferences
  getPreferences: protectedProcedure.query(async ({ ctx }) => {
    const prefs = await db.getNotificationPrefs(ctx.user.id);
    return prefs || {
      alertSeverity: ["critical", "high"],
      pushEnabled: true,
      voiceEnabled: false,
    };
  }),

  // Update preferences
  updatePreferences: protectedProcedure
    .input(z.object({
      alertSeverity: z.array(z.string()).optional(),
      pushEnabled: z.boolean().optional(),
      voiceEnabled: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await db.upsertNotificationPrefs({
        userId: ctx.user.id,
        alertSeverity: input.alertSeverity,
        pushEnabled: input.pushEnabled,
        voiceEnabled: input.voiceEnabled,
      });
      return { success: true };
    }),
});

// Voice interface router
const voiceRouter = router({
  // Transcribe audio using real speech-to-text
  transcribe: protectedProcedure
    .input(z.object({
      audioUrl: z.string(), // URL to uploaded audio file
      language: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const result = await transcribeAudio({
        audioUrl: input.audioUrl,
        language: input.language,
        prompt: "Transcribe the Guardian's voice command for network monitoring",
      });
      
      if ('error' in result) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: result.error,
        });
      }
      
      return {
        text: result.text,
        language: result.language,
        duration: result.duration,
        segments: result.segments,
      };
    }),

  // Process voice query with transcription + LLM response
  processQuery: protectedProcedure
    .input(z.object({
      audioData: z.string(), // Base64 encoded audio
      mimeType: z.string().default("audio/webm"),
    }))
    .mutation(async ({ ctx, input }) => {
      // Rate limit: 5 voice query requests per minute per user
      enforceRateLimit(llmVoiceLimiter, ctx.user.id);

      // Step 1: Decode base64 audio and upload to storage
      const audioBuffer = Buffer.from(input.audioData, 'base64');
      const audioKey = `voice/${ctx.user.id}/${nanoid()}.webm`;
      
      const { url: audioUrl } = await storagePut(audioKey, audioBuffer, input.mimeType);
      
      // Step 2: Transcribe audio using Whisper API
      const transcriptionResult = await transcribeAudio({
        audioUrl,
        language: "en",
        prompt: "Transcribe the Guardian's voice command for network monitoring and Destiny 2",
      });
      
      let transcription: string;
      if ('error' in transcriptionResult) {
        // Fallback if transcription fails
        transcription = "Unable to transcribe audio";
        console.error("Transcription error:", transcriptionResult.error);
      } else {
        transcription = transcriptionResult.text;
      }
      
      // Step 3: Generate Ghost response using LLM
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content: `You are Ghost, a helpful AI assistant from Destiny 2. You help Guardians monitor their network using ExtraHop. Respond in character as Ghost - helpful, slightly witty, and knowledgeable. Keep responses brief and actionable.

You can help with:
- Network status and health checks
- Device monitoring (called "Guardians" in our system)
- Alert management and threat detection
- Crucible Operations (PvP network analysis)
- Bungie API integration for Destiny 2 stats
- Loadout optimization
- Lore questions about Destiny 2

If the user asks about something outside these topics, gently redirect them.`,
          },
          {
            role: "user",
            content: transcription,
          },
        ],
      });

      const ghostResponse = response.choices?.[0]?.message?.content || 
        "Guardian, I'm having trouble processing that request. Please try again.";

      return {
        transcription,
        response: ghostResponse,
        audioUrl, // Return for debugging/playback
      };
    }),
});

// Crucible Operations Center router
const crucibleRouter = router({
  // Get terminology mappings
  getTerminology: publicProcedure.query(() => {
    return crucible.crucibleTerminology;
  }),

  // Register PS5 device for monitoring
  registerDevice: protectedProcedure
    .input(z.object({
      configId: z.number(),
      extrahopDeviceId: z.number().optional(),
      deviceName: z.string(),
      macAddress: z.string().optional(),
      ipAddress: z.string().optional(),
      platform: z.string().default("PS5"),
    }))
    .mutation(async ({ ctx, input }) => {
      const deviceId = await db.createCrucibleDevice({
        userId: ctx.user.id,
        configId: input.configId,
        extrahopDeviceId: input.extrahopDeviceId,
        deviceName: input.deviceName,
        macAddress: input.macAddress,
        ipAddress: input.ipAddress,
        platform: input.platform,
      });
      return { success: true, deviceId };
    }),

  // Get registered devices
  getDevices: protectedProcedure.query(async ({ ctx }) => {
    return db.getCrucibleDevices(ctx.user.id);
  }),

  // Delete device
  deleteDevice: protectedProcedure
    .input(z.object({ deviceId: z.number() }))
    .mutation(async ({ input }) => {
      await db.deleteCrucibleDevice(input.deviceId);
      return { success: true };
    }),

  // Start monitoring a match
  startMatch: protectedProcedure
    .input(z.object({
      deviceId: z.number(),
      gameMode: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Check for existing active match
      const activeMatch = await db.getActiveMatch(input.deviceId);
      if (activeMatch) {
        return { success: false, error: "Match already in progress", matchId: activeMatch.id };
      }

      const matchId = await db.createCrucibleMatch({
        userId: ctx.user.id,
        deviceId: input.deviceId,
        matchState: "matchmaking",
        gameMode: input.gameMode,
        startTime: new Date(),
      });

      // Create match start event
      await db.createCrucibleEvent({
        matchId,
        timestampNs: BigInt(Date.now() * 1000000),
        eventType: "match_start",
        severity: "info",
        description: "Match monitoring initiated",
      });

      return { success: true, matchId };
    }),

  // End a match
  endMatch: protectedProcedure
    .input(z.object({
      matchId: z.number(),
      result: z.enum(["victory", "defeat", "mercy", "disconnect", "unknown"]).optional(),
    }))
    .mutation(async ({ input }) => {
      const match = await db.getCrucibleMatchById(input.matchId);
      if (!match) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Match not found" });
      }

      const endTime = new Date();
      const durationMs = match.startTime ? endTime.getTime() - match.startTime.getTime() : 0;

      // Get metrics to calculate averages
      const metrics = await db.getMatchMetrics(input.matchId);
      let avgLatency = 0, maxLatency = 0, minLatency = 999999, avgJitter = 0;
      let totalPacketsLost = 0, totalPacketsSent = 0;

      if (metrics.length > 0) {
        const latencies = metrics.filter(m => m.latencyMs).map(m => m.latencyMs!);
        if (latencies.length > 0) {
          avgLatency = Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length);
          maxLatency = Math.max(...latencies);
          minLatency = Math.min(...latencies);
        }
        const jitters = metrics.filter(m => m.jitterMs).map(m => m.jitterMs!);
        if (jitters.length > 0) {
          avgJitter = Math.round(jitters.reduce((a, b) => a + b, 0) / jitters.length);
        }
        totalPacketsLost = metrics.reduce((sum, m) => sum + Number(m.packetsLost || 0), 0);
        totalPacketsSent = metrics.reduce((sum, m) => sum + Number(m.packetsSent || 0), 0);
      }

      const packetLossPercent = totalPacketsSent > 0 
        ? Math.round((totalPacketsLost / totalPacketsSent) * 10000) 
        : 0;

      // Get peer count
      const peers = await db.getMatchPeers(input.matchId);

      await db.updateCrucibleMatch(input.matchId, {
        matchState: "post_game",
        endTime,
        durationMs: durationMs,
        result: input.result || "unknown",
        avgLatencyMs: avgLatency,
        maxLatencyMs: maxLatency,
        minLatencyMs: minLatency === 999999 ? 0 : minLatency,
        avgJitterMs: avgJitter,
        packetLossPercent,
        peerCount: peers.length,
      });

      // Create match end event
      await db.createCrucibleEvent({
        matchId: input.matchId,
        timestampNs: BigInt(Date.now() * 1000000),
        eventType: "match_end",
        severity: "info",
        description: `Match ended: ${input.result || "unknown"}`,
      });

      return { success: true };
    }),

  // Update match state
  updateMatchState: protectedProcedure
    .input(z.object({
      matchId: z.number(),
      state: z.enum(["orbit", "matchmaking", "loading", "in_match", "post_game", "unknown"]),
    }))
    .mutation(async ({ input }) => {
      await db.updateCrucibleMatch(input.matchId, { matchState: input.state });
      return { success: true };
    }),

  // Record metrics sample
  recordMetrics: protectedProcedure
    .input(z.object({
      matchId: z.number(),
      latencyMs: z.number().optional(),
      jitterMs: z.number().optional(),
      packetsSent: z.number().optional(),
      packetsReceived: z.number().optional(),
      packetsLost: z.number().optional(),
      bytesSent: z.number().optional(),
      bytesReceived: z.number().optional(),
      bungieTrafficBytes: z.number().optional(),
      p2pTrafficBytes: z.number().optional(),
    }))
    .mutation(async ({ input }) => {
      const timestampNs = BigInt(Date.now() * 1000000);

      await db.createCrucibleMetric({
        matchId: input.matchId,
        timestampNs,
        latencyMs: input.latencyMs,
        jitterMs: input.jitterMs,
        packetsSent: input.packetsSent,
        packetsReceived: input.packetsReceived,
        packetsLost: input.packetsLost,
        bytesSent: input.bytesSent,
        bytesReceived: input.bytesReceived,
        bungieTrafficBytes: input.bungieTrafficBytes,
        p2pTrafficBytes: input.p2pTrafficBytes,
      });

      // Check for lag spike
      if (input.latencyMs) {
        const recentMetrics = await db.getRecentMetrics(input.matchId, 10);
        const avgLatency = recentMetrics.length > 0
          ? recentMetrics.reduce((sum, m) => sum + (m.latencyMs || 0), 0) / recentMetrics.length
          : input.latencyMs;

        const spike = crucible.detectLagSpike(input.latencyMs, avgLatency);
        if (spike.isSpike) {
          await db.createCrucibleEvent({
            matchId: input.matchId,
            timestampNs,
            eventType: "lag_spike",
            severity: spike.severity || "warning",
            description: spike.description,
            latencyMs: input.latencyMs,
          });
        }
      }

      return { success: true };
    }),

  // Record peer connection
  recordPeer: protectedProcedure
    .input(z.object({
      matchId: z.number(),
      peerIp: z.string(),
      peerPort: z.number().optional(),
      avgLatencyMs: z.number().optional(),
      geoCountry: z.string().optional(),
      geoRegion: z.string().optional(),
      geoCity: z.string().optional(),
      isp: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      // Check if peer already exists
      const existingPeer = await db.getPeerByIp(input.matchId, input.peerIp);
      
      if (existingPeer) {
        await db.updateCruciblePeer(existingPeer.id, {
          avgLatencyMs: input.avgLatencyMs,
        });
        return { success: true, peerId: existingPeer.id, isNew: false };
      }

      const peerId = await db.createCruciblePeer({
        matchId: input.matchId,
        peerIp: input.peerIp,
        peerPort: input.peerPort,
        connectionStartTime: new Date(),
        avgLatencyMs: input.avgLatencyMs,
        geoCountry: input.geoCountry,
        geoRegion: input.geoRegion,
        geoCity: input.geoCity,
        isp: input.isp,
      });

      // Create peer joined event
      await db.createCrucibleEvent({
        matchId: input.matchId,
        timestampNs: BigInt(Date.now() * 1000000),
        eventType: "peer_joined",
        severity: "info",
        description: `Guardian connected from ${input.geoCity || input.geoCountry || "unknown location"}`,
        affectedPeerIp: input.peerIp,
      });

      return { success: true, peerId, isNew: true };
    }),

  // Get active match
  getActiveMatch: protectedProcedure
    .input(z.object({ deviceId: z.number() }))
    .query(async ({ input }) => {
      return db.getActiveMatch(input.deviceId);
    }),

  // Get match history
  getMatchHistory: protectedProcedure
    .input(z.object({ limit: z.number().default(20) }))
    .query(async ({ ctx, input }) => {
      return db.getCrucibleMatches(ctx.user.id, input.limit);
    }),

  // Get match details with metrics, peers, and events
  getMatchDetails: protectedProcedure
    .input(z.object({ matchId: z.number() }))
    .query(async ({ input }) => {
      const match = await db.getCrucibleMatchById(input.matchId);
      if (!match) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Match not found" });
      }

      const [metrics, peers, events, lagSpikeCount] = await Promise.all([
        db.getMatchMetrics(input.matchId),
        db.getMatchPeers(input.matchId),
        db.getMatchEvents(input.matchId),
        db.getLagSpikeCount(input.matchId),
      ]);

      // Generate match summary
      const summary = crucible.generateMatchSummary({
        durationMs: Number(match.durationMs || 0),
        avgLatencyMs: match.avgLatencyMs || 0,
        maxLatencyMs: match.maxLatencyMs || 0,
        packetLossPercent: (match.packetLossPercent || 0) / 100,
        avgJitterMs: match.avgJitterMs || 0,
        peerCount: peers.length,
        lagSpikeCount,
      });

      return {
        match,
        metrics: metrics.map(m => ({
          ...m,
          timestampNs: m.timestampNs.toString(),
          packetsSent: m.packetsSent ? Number(m.packetsSent) : null,
          packetsReceived: m.packetsReceived ? Number(m.packetsReceived) : null,
          packetsLost: m.packetsLost ? Number(m.packetsLost) : null,
          bytesSent: m.bytesSent ? Number(m.bytesSent) : null,
          bytesReceived: m.bytesReceived ? Number(m.bytesReceived) : null,
          bungieTrafficBytes: m.bungieTrafficBytes ? Number(m.bungieTrafficBytes) : null,
          p2pTrafficBytes: m.p2pTrafficBytes ? Number(m.p2pTrafficBytes) : null,
        })),
        peers: peers.map(p => ({
          ...p,
          packetsSent: p.packetsSent ? Number(p.packetsSent) : null,
          packetsReceived: p.packetsReceived ? Number(p.packetsReceived) : null,
          bytesSent: p.bytesSent ? Number(p.bytesSent) : null,
          bytesReceived: p.bytesReceived ? Number(p.bytesReceived) : null,
        })),
        events: events.map(e => ({
          ...e,
          timestampNs: e.timestampNs.toString(),
        })),
        summary,
      };
    }),

  // Get real-time metrics for active match
  getLiveMetrics: protectedProcedure
    .input(z.object({ matchId: z.number(), limit: z.number().default(60) }))
    .query(async ({ input }) => {
      const metrics = await db.getRecentMetrics(input.matchId, input.limit);
      const events = await db.getRecentEvents(input.matchId, 10);
      const peers = await db.getMatchPeers(input.matchId);

      // Calculate current connection quality
      const latestMetric = metrics[0];
      let connectionQuality = null;
      if (latestMetric?.latencyMs) {
        const avgLatency = metrics.slice(0, 10).reduce((sum, m) => sum + (m.latencyMs || 0), 0) / Math.min(10, metrics.length);
        const packetLoss = latestMetric.packetsLost && latestMetric.packetsSent
          ? (Number(latestMetric.packetsLost) / Number(latestMetric.packetsSent)) * 100
          : 0;
        connectionQuality = crucible.rateConnectionQuality(
          latestMetric.latencyMs,
          packetLoss,
          latestMetric.jitterMs || 0
        );
      }

      return {
        metrics: metrics.map(m => ({
          ...m,
          timestampNs: m.timestampNs.toString(),
          packetsSent: m.packetsSent ? Number(m.packetsSent) : null,
          packetsReceived: m.packetsReceived ? Number(m.packetsReceived) : null,
          packetsLost: m.packetsLost ? Number(m.packetsLost) : null,
          bytesSent: m.bytesSent ? Number(m.bytesSent) : null,
          bytesReceived: m.bytesReceived ? Number(m.bytesReceived) : null,
        })),
        events: events.map(e => ({
          ...e,
          timestampNs: e.timestampNs.toString(),
        })),
        peers: peers.map(p => ({
          ...p,
          packetsSent: p.packetsSent ? Number(p.packetsSent) : null,
          packetsReceived: p.packetsReceived ? Number(p.packetsReceived) : null,
          bytesSent: p.bytesSent ? Number(p.bytesSent) : null,
          bytesReceived: p.bytesReceived ? Number(p.bytesReceived) : null,
        })),
        connectionQuality,
        peerCount: peers.length,
      };
    }),

  // Get user's overall Crucible stats
  getStats: protectedProcedure.query(async ({ ctx }) => {
    return db.getMatchStats(ctx.user.id);
  }),

  // Detect match state from current traffic
  detectMatchState: protectedProcedure
    .input(z.object({
      bytesPerSecond: z.number(),
      peerCount: z.number(),
      bungieTrafficPercent: z.number(),
      p2pTrafficPercent: z.number(),
      previousState: z.string().optional(),
    }))
    .query(({ input }) => {
      return crucible.detectMatchState(input);
    }),

  // Rate connection quality
  rateConnection: publicProcedure
    .input(z.object({
      latencyMs: z.number(),
      packetLossPercent: z.number(),
      jitterMs: z.number(),
    }))
    .query(({ input }) => {
      return crucible.rateConnectionQuality(
        input.latencyMs,
        input.packetLossPercent,
        input.jitterMs
      );
    }),

  // ============ REAL-TIME METRICS (1-second polling) ============

  // Get real-time 1-second metrics for a device from ExtraHop
  getRealtimeDeviceMetrics: protectedProcedure
    .input(z.object({
      deviceId: z.number(),
    }))
    .query(async ({ ctx, input }) => {
      const config = await db.getExtrahopConfigByUser(ctx.user.id);
      if (!config) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ExtraHop not configured" });
      }

      try {
        const client = new ExtrahopClient({ apiUrl: config.apiUrl, apiKey: config.apiKey });
        
        // Get 1-second granularity metrics
        const metrics = await client.queryMetrics({
          cycle: "1sec",
          from: -30000, // Last 30 seconds
          until: 0,
          metric_category: "net",
          object_type: "device",
          object_ids: [input.deviceId],
          metric_specs: [
            { name: "bytes_in" },
            { name: "bytes_out" },
            { name: "pkts_in" },
            { name: "pkts_out" },
            { name: "rto_in" },
            { name: "rto_out" },
          ],
        });

        // Get TCP metrics for latency
        const tcpMetrics = await client.queryMetrics({
          cycle: "1sec",
          from: -30000,
          until: 0,
          metric_category: "tcp",
          object_type: "device",
          object_ids: [input.deviceId],
          metric_specs: [
            { name: "rtt" },
            { name: "retrans_out" },
          ],
        });

        // Parse and combine metrics
        const dataPoints: any[] = [];
        const stats = metrics.stats || [];
        const tcpStats = tcpMetrics.stats || [];

        for (let i = 0; i < stats.length; i++) {
          const netStat = stats[i];
          const tcpStat = tcpStats[i];
          
          if (netStat?.values) {
            const timestamp = netStat.time;
            const bytesIn = netStat.values[0]?.[0] || 0;
            const bytesOut = netStat.values[1]?.[0] || 0;
            const pktsIn = netStat.values[2]?.[0] || 0;
            const pktsOut = netStat.values[3]?.[0] || 0;
            const rtoIn = netStat.values[4]?.[0] || 0;
            const rtoOut = netStat.values[5]?.[0] || 0;
            
            const rtt = tcpStat?.values?.[0]?.[0] || 0;
            const retrans = tcpStat?.values?.[1]?.[0] || 0;

            // Calculate jitter from RTT variance
            const jitter = i > 0 && dataPoints[i-1]?.rtt 
              ? Math.abs(rtt - dataPoints[i-1].rtt) 
              : 0;

            dataPoints.push({
              timestamp,
              bytesIn,
              bytesOut,
              pktsIn,
              pktsOut,
              rtoIn,
              rtoOut,
              latencyMs: rtt,
              jitterMs: jitter,
              retransmits: retrans,
              packetLoss: pktsOut > 0 ? (retrans / pktsOut) * 100 : 0,
            });
          }
        }

        // Calculate current connection quality from latest data
        const latest = dataPoints[dataPoints.length - 1];
        let connectionQuality = null;
        if (latest) {
          connectionQuality = crucible.rateConnectionQuality(
            latest.latencyMs || 0,
            latest.packetLoss || 0,
            latest.jitterMs || 0
          );
        }

        return {
          dataPoints,
          connectionQuality,
          timestamp: Date.now(),
        };
      } catch (error: any) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      }
    }),

  // Get peer connections in real-time
  getRealtimePeers: protectedProcedure
    .input(z.object({
      deviceId: z.number(),
    }))
    .query(async ({ ctx, input }) => {
      const config = await db.getExtrahopConfigByUser(ctx.user.id);
      if (!config) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ExtraHop not configured" });
      }

      try {
        const client = new ExtrahopClient({ apiUrl: config.apiUrl, apiKey: config.apiKey });
        
        // Get topology to find peers
        const topology = await client.getDeviceTopology(input.deviceId, -60000);
        
        // Get flow records for more detail
        const flows = await client.getDevicePeerRecords(input.deviceId, -60000);

        return {
          peers: topology.nodes.filter(n => n.id !== input.deviceId),
          edges: topology.edges,
          flowCount: flows?.records?.length || 0,
          timestamp: Date.now(),
        };
      } catch (error: any) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      }
    }),

  // ============ PCAP DOWNLOAD ============

  // Download PCAP for a device during a time range with optional BPF filter
  downloadPcap: protectedProcedure
    .input(z.object({
      deviceIp: z.string(),
      fromMs: z.number(),
      untilMs: z.number().optional(),
      limitBytes: z.number().optional().default(100000000), // 100MB default
      bpfFilter: z.string().optional(), // Berkeley Packet Filter expression
    }))
    .mutation(async ({ ctx, input }) => {
      const config = await db.getExtrahopConfigByUser(ctx.user.id);
      if (!config) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ExtraHop not configured" });
      }

      try {
        const client = new ExtrahopClient({ apiUrl: config.apiUrl, apiKey: config.apiKey });
        
        const pcapData = await client.downloadDevicePcap(
          input.deviceIp,
          input.fromMs,
          input.untilMs || 0,
          input.limitBytes,
          input.bpfFilter
        );

        // Convert ArrayBuffer to base64 for transport
        const base64 = Buffer.from(pcapData).toString("base64");
        const filename = `crucible_${input.deviceIp.replace(/\./g, "_")}_${Date.now()}.pcap`;

        return {
          success: true,
          filename,
          data: base64,
          sizeBytes: pcapData.byteLength,
        };
      } catch (error: any) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      }
    }),

  // Download PCAP for a specific match
  downloadMatchPcap: protectedProcedure
    .input(z.object({
      matchId: z.number(),
    }))
    .mutation(async ({ ctx, input }) => {
      const config = await db.getExtrahopConfigByUser(ctx.user.id);
      if (!config) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ExtraHop not configured" });
      }

      // Get match details
      const match = await db.getCrucibleMatchById(input.matchId);
      if (!match) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Match not found" });
      }

      // Get the device to find IP
      const device = await db.getCrucibleDeviceById(match.deviceId);
      if (!device?.ipAddress) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Device IP address not available" });
      }

      try {
        const client = new ExtrahopClient({ apiUrl: config.apiUrl, apiKey: config.apiKey });
        
        const fromMs = match.startTime ? match.startTime.getTime() : Date.now() - 3600000;
        const untilMs = match.endTime ? match.endTime.getTime() : 0;

        const pcapData = await client.downloadDevicePcap(
          device.ipAddress,
          fromMs,
          untilMs,
          100000000 // 100MB limit
        );

        const base64 = Buffer.from(pcapData).toString("base64");
        const filename = `crucible_match_${input.matchId}_${match.gameMode || "unknown"}.pcap`;

        return {
          success: true,
          filename,
          data: base64,
          sizeBytes: pcapData.byteLength,
          matchDuration: match.durationMs ? Number(match.durationMs) : null,
        };
      } catch (error: any) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      }
    }),

  // Download PCAP for peer-to-peer traffic
  downloadPeerPcap: protectedProcedure
    .input(z.object({
      deviceIp: z.string(),
      peerIp: z.string(),
      fromMs: z.number(),
      untilMs: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const config = await db.getExtrahopConfigByUser(ctx.user.id);
      if (!config) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ExtraHop not configured" });
      }

      try {
        const client = new ExtrahopClient({ apiUrl: config.apiUrl, apiKey: config.apiKey });
        
        const pcapData = await client.downloadPeerPcap(
          input.deviceIp,
          input.peerIp,
          input.fromMs,
          input.untilMs || 0
        );

        const base64 = Buffer.from(pcapData).toString("base64");
        const filename = `crucible_p2p_${input.deviceIp.replace(/\./g, "_")}_${input.peerIp.replace(/\./g, "_")}_${Date.now()}.pcap`;

        return {
          success: true,
          filename,
          data: base64,
          sizeBytes: pcapData.byteLength,
        };
      } catch (error: any) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      }
    }),
});

// Bungie API router for Destiny 2 match data
const bungieRouter = router({
  // Save Bungie API configuration
  saveConfig: protectedProcedure
    .input(z.object({
      apiKey: z.string().min(1),
      bungieName: z.string().min(1), // e.g., "Guardian#1234"
      autoSync: z.boolean().optional().default(true),
    }))
    .mutation(async ({ ctx, input }) => {
      // Rate limit: 25 Bungie API requests per minute per user
      enforceRateLimit(bungieApiLimiter, ctx.user.id);

      // Parse Bungie name
      const client = new BungieClient(input.apiKey);
      const { displayName, displayNameCode } = client.parseBungieName(input.bungieName);
      
      // Search for player to get membership info
      const players = await client.searchPlayerByBungieName(
        displayName,
        displayNameCode,
        MembershipType.All
      );
      
      if (players.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Player not found" });
      }
      
      // Prefer PSN for PS5 users
      const player = players.find(p => p.membershipType === MembershipType.PSN) || players[0];
      
      // Get profile to find characters
      const profile = await client.getProfile(
        player.membershipType,
        player.membershipId,
        [100, 200] // Profiles, Characters
      );
      
      // Find primary character (highest light level)
      let primaryCharacterId: string | undefined;
      let characterClass: string | undefined;
      let lightLevel: number | undefined;
      
      if (profile.characters?.data) {
        const characters = Object.values(profile.characters.data);
        const primary = characters.sort((a, b) => b.light - a.light)[0];
        if (primary) {
          primaryCharacterId = primary.characterId;
          characterClass = client.getClassName(primary.classType);
          lightLevel = primary.light;
        }
      }
      
      // Save config to database
      await db.saveBungieConfig({
        userId: ctx.user.id,
        apiKey: input.apiKey,
        bungieName: input.bungieName,
        membershipType: player.membershipType,
        membershipId: player.membershipId,
        primaryCharacterId,
        characterClass,
        lightLevel,
        autoSync: input.autoSync,
        lastSyncAt: new Date(),
      });
      
      return {
        success: true,
        player: {
          displayName: player.displayName,
          bungieGlobalDisplayName: player.bungieGlobalDisplayName,
          membershipType: player.membershipType,
          membershipId: player.membershipId,
          characterClass,
          lightLevel,
        },
      };
    }),

  // Get user's Bungie config
  getConfig: protectedProcedure.query(async ({ ctx }) => {
    return await db.getBungieConfigByUser(ctx.user.id);
  }),

  // Get recent Crucible matches from Bungie API
  getRecentMatches: protectedProcedure
    .input(z.object({
      count: z.number().min(1).max(50).optional().default(10),
      mode: z.number().optional(), // DestinyActivityModeType
    }))
    .query(async ({ ctx, input }) => {
      // Rate limit: 25 Bungie API requests per minute per user
      enforceRateLimit(bungieApiLimiter, ctx.user.id);

      const config = await db.getBungieConfigByUser(ctx.user.id);
      if (!config) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Bungie API not configured" });
      }
      
      const client = new BungieClient(config.apiKey);
      
      const matches = await client.getRecentCrucibleMatches(
        config.membershipType!,
        config.membershipId!,
        config.primaryCharacterId!,
        input.count
      );
      
      // Store matches in database
      for (const match of matches) {
        await db.saveBungieMatch({
          userId: ctx.user.id,
          activityId: match.activityId,
          period: new Date(match.period),
          mode: match.mode,
          modeName: match.modeName,
          mapHash: match.mapHash,
          durationSeconds: match.duration,
          isPrivate: match.isPrivate,
          kills: match.kills,
          deaths: match.deaths,
          assists: match.assists,
          kd: match.kd.toString(),
          kda: match.kda.toString(),
          efficiency: match.efficiency.toString(),
          score: match.score,
          standing: match.standing,
          teamScore: match.teamScore,
          opponentScore: match.opponentScore,
          precisionKills: match.precisionKills,
          superKills: match.superKills,
          grenadeKills: match.grenadeKills,
          meleeKills: match.meleeKills,
          abilityKills: match.abilityKills,
          longestKillSpree: match.longestKillSpree,
          pgcrData: match.raw.pgcr,
        });
      }
      
      // Update last sync time
      await db.updateBungieConfigLastSync(ctx.user.id);
      
      return matches.map(m => ({
        activityId: m.activityId,
        period: m.period,
        modeName: m.modeName,
        mapName: getMapNameFromHash(m.mapHash),
        mapHash: m.mapHash,
        duration: m.duration,
        kills: m.kills,
        deaths: m.deaths,
        assists: m.assists,
        kd: m.kd,
        kda: m.kda,
        standing: m.standing,
        teamScore: m.teamScore,
        opponentScore: m.opponentScore,
      }));
    }),

  // Get stored matches from database
  getStoredMatches: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).optional().default(25),
      offset: z.number().min(0).optional().default(0),
    }))
    .query(async ({ ctx, input }) => {
      return await db.getBungieMatches(ctx.user.id, input.limit, input.offset);
    }),

  // Get match details with PGCR
  getMatchDetails: protectedProcedure
    .input(z.object({
      activityId: z.string(),
    }))
    .query(async ({ ctx, input }) => {
      // First check database (no rate limit needed for cached results)
      const stored = await db.getBungieMatchByActivityId(input.activityId);
      if (stored?.pgcrData) {
        return stored;
      }
      
      // Rate limit only when hitting external API
      enforceRateLimit(bungieApiLimiter, ctx.user.id);

      // Fetch from API if not in database
      const config = await db.getBungieConfigByUser(ctx.user.id);
      if (!config) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Bungie API not configured" });
      }
      
      const client = new BungieClient(config.apiKey);
      const pgcr = await client.getPostGameCarnageReport(input.activityId);
      
      return {
        activityId: input.activityId,
        pgcrData: pgcr,
      };
    }),

  // Correlate network metrics with match performance
  correlateMatch: protectedProcedure
    .input(z.object({
      bungieActivityId: z.string(),
      crucibleMatchId: z.number().optional(),
      networkMetrics: z.object({
        avgLatency: z.number(),
        maxLatency: z.number(),
        minLatency: z.number(),
        avgJitter: z.number(),
        maxJitter: z.number(),
        packetLoss: z.number(),
        lagSpikeCount: z.number(),
      }),
    }))
    .mutation(async ({ ctx, input }) => {
      // Get match data
      const match = await db.getBungieMatchByActivityId(input.bungieActivityId);
      if (!match) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Match not found" });
      }
      
      // Analyze correlation
      const correlation = analyzeNetworkMatchCorrelation(
        {
          activityId: match.activityId,
          period: match.period.toISOString(),
          mode: match.mode,
          modeName: match.modeName || '',
          mapHash: Number(match.mapHash) || 0,
          duration: match.durationSeconds || 0,
          isPrivate: match.isPrivate,
          kills: match.kills,
          deaths: match.deaths,
          assists: match.assists,
          kd: parseFloat(match.kd || '0'),
          kda: parseFloat(match.kda || '0'),
          efficiency: parseFloat(match.efficiency || '0'),
          score: match.score || 0,
          standing: match.standing || 0,
          raw: {},
        },
        input.networkMetrics
      );
      
      // Save correlation to database
      await db.saveMatchCorrelation({
        userId: ctx.user.id,
        bungieMatchId: match.id,
        crucibleMatchId: input.crucibleMatchId,
        avgLatencyMs: input.networkMetrics.avgLatency.toString(),
        maxLatencyMs: input.networkMetrics.maxLatency.toString(),
        minLatencyMs: input.networkMetrics.minLatency.toString(),
        avgJitterMs: input.networkMetrics.avgJitter.toString(),
        maxJitterMs: input.networkMetrics.maxJitter.toString(),
        packetLossPercent: input.networkMetrics.packetLoss.toString(),
        lagSpikeCount: input.networkMetrics.lagSpikeCount,
        performanceImpact: correlation.performanceImpact,
        insights: correlation.insights,
      });
      
      return correlation;
    }),

  // Get correlation insights for a match
  getCorrelation: protectedProcedure
    .input(z.object({
      bungieActivityId: z.string(),
    }))
    .query(async ({ ctx, input }) => {
      const match = await db.getBungieMatchByActivityId(input.bungieActivityId);
      if (!match) {
        return null;
      }
      
      return await db.getMatchCorrelationByBungieMatch(match.id);
    }),

  // Get aggregated weapon stats from recent matches
  getWeaponStats: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).optional().default(25),
    }))
    .query(async ({ ctx, input }) => {
      const matches = await db.getBungieMatches(ctx.user.id, input.limit, 0);
      
      // Aggregate weapon data from PGCR
      const weaponStats: Record<number, {
        referenceId: number;
        name: string;
        kills: number;
        precisionKills: number;
        matchesUsed: number;
      }> = {};
      
      for (const match of matches) {
        if (!match.pgcrData) continue;
        
        const pgcr = match.pgcrData as any;
        if (!pgcr?.entries) continue;
        
        // Find player's entry
        const config = await db.getBungieConfigByUser(ctx.user.id);
        if (!config?.membershipId) continue;
        
        const playerEntry = pgcr.entries.find(
          (e: any) => e.player?.destinyUserInfo?.membershipId === config.membershipId
        );
        
        if (!playerEntry?.extended?.weapons) continue;
        
        for (const weapon of playerEntry.extended.weapons) {
          const refId = weapon.referenceId;
          if (!weaponStats[refId]) {
            weaponStats[refId] = {
              referenceId: refId,
              name: getWeaponNameFromHash(refId),
              kills: 0,
              precisionKills: 0,
              matchesUsed: 0,
            };
          }
          
          weaponStats[refId].kills += weapon.values?.uniqueWeaponKills?.basic?.value || 0;
          weaponStats[refId].precisionKills += weapon.values?.uniqueWeaponPrecisionKills?.basic?.value || 0;
          weaponStats[refId].matchesUsed += 1;
        }
      }
      
      // Sort by kills and return top weapons
      const sortedWeapons = Object.values(weaponStats)
        .sort((a, b) => b.kills - a.kills)
        .slice(0, 20);
      
      // Calculate totals
      const totalKills = sortedWeapons.reduce((sum, w) => sum + w.kills, 0);
      const totalPrecisionKills = sortedWeapons.reduce((sum, w) => sum + w.precisionKills, 0);
      
      return {
        weapons: sortedWeapons.map(w => ({
          ...w,
          killPercentage: totalKills > 0 ? (w.kills / totalKills) * 100 : 0,
          precisionPercentage: w.kills > 0 ? (w.precisionKills / w.kills) * 100 : 0,
          avgKillsPerMatch: w.matchesUsed > 0 ? w.kills / w.matchesUsed : 0,
        })),
        totalKills,
        totalPrecisionKills,
        precisionRate: totalKills > 0 ? (totalPrecisionKills / totalKills) * 100 : 0,
        matchesAnalyzed: matches.length,
      };
    }),

  // Get player profile from Bungie API
  getProfile: protectedProcedure.query(async ({ ctx }) => {
    // Rate limit: 25 Bungie API requests per minute per user
    enforceRateLimit(bungieApiLimiter, ctx.user.id);

    const config = await db.getBungieConfigByUser(ctx.user.id);
    if (!config) {
      return null;
    }
    
    const client = new BungieClient(config.apiKey);
    const profile = await client.getProfile(
      config.membershipType!,
      config.membershipId!,
      [100, 200]
    );
    
    return {
      bungieName: config.bungieName,
      membershipType: config.membershipType,
      membershipId: config.membershipId,
      characterClass: config.characterClass,
      lightLevel: config.lightLevel,
      lastSyncAt: config.lastSyncAt,
      characters: profile.characters?.data ? Object.values(profile.characters.data).map(c => ({
        characterId: c.characterId,
        classType: c.classType,
        className: client.getClassName(c.classType),
        light: c.light,
        emblemPath: client.getAssetUrl(c.emblemPath || ''),
        emblemBackgroundPath: client.getAssetUrl(c.emblemBackgroundPath || ''),
      })) : [],
    };
  }),
});

// Achievements/Triumphs router
const achievementsRouter = router({
  // Get all achievement definitions
  getDefinitions: publicProcedure.query(() => {
    return {
      achievements: Object.values(ACHIEVEMENT_DEFINITIONS).map(a => ({
        ...a,
        tierColor: getAchievementTierColor(a.tier),
        categoryIcon: getAchievementCategoryIcon(a.category),
      })),
      totalPointsAvailable: getTotalTriumphPointsAvailable(),
      categories: ['combat', 'boss', 'flawless', 'score', 'class', 'weapon', 'survival', 'collection', 'special'],
      tiers: ['bronze', 'silver', 'gold', 'platinum', 'exotic'],
    };
  }),

  // Get user's triumph stats
  getStats: protectedProcedure.query(async ({ ctx }) => {
    const stats = await db.getOrCreateTriumphStats(ctx.user.id);
    return stats;
  }),

  // Get user's achievement progress
  getProgress: protectedProcedure.query(async ({ ctx }) => {
    const achievements = await db.getUserAchievements(ctx.user.id);
    const stats = await db.getOrCreateTriumphStats(ctx.user.id);
    
    // Calculate progress for all achievements
    const progress = Object.values(ACHIEVEMENT_DEFINITIONS).map(def => {
      const userAch = achievements.find(a => a.achievementId === def.id);
      let currentValue = userAch?.currentValue || 0;
      
      // For special achievements, calculate from stats
      if (def.statKey === 'special') {
        currentValue = calculateSpecialAchievementProgress(def.id, stats as unknown as Record<string, number>);
      } else if (def.statKey && stats[def.statKey as keyof typeof stats] !== undefined) {
        currentValue = Number(stats[def.statKey as keyof typeof stats]) || 0;
      }
      
      const isCompleted = userAch?.isCompleted || currentValue >= def.targetValue;
      const progressPercent = Math.min(100, (currentValue / def.targetValue) * 100);
      
      return {
        ...def,
        tierColor: getAchievementTierColor(def.tier),
        categoryIcon: getAchievementCategoryIcon(def.category),
        currentValue,
        isCompleted,
        progressPercent,
        completedAt: userAch?.completedAt,
        claimedReward: userAch?.claimedReward || false,
      };
    });
    
    return {
      progress,
      totalCompleted: progress.filter(p => p.isCompleted).length,
      totalPoints: stats.totalTriumphPoints,
      totalPointsAvailable: getTotalTriumphPointsAvailable(),
      titlesEarned: (stats.titlesEarned as string[]) || [],
    };
  }),

  // Get pending notifications
  getNotifications: protectedProcedure.query(async ({ ctx }) => {
    const notifications = await db.getPendingAchievementNotifications(ctx.user.id);
    return notifications.map(n => {
      const def = ACHIEVEMENT_DEFINITIONS[n.achievementId as keyof typeof ACHIEVEMENT_DEFINITIONS];
      return {
        ...n,
        achievement: def ? {
          ...def,
          tierColor: getAchievementTierColor(def.tier),
          categoryIcon: getAchievementCategoryIcon(def.category),
        } : null,
      };
    });
  }),

  // Mark notification as shown
  dismissNotification: protectedProcedure
    .input(z.object({ notificationId: z.number() }))
    .mutation(async ({ input }) => {
      await db.markNotificationShown(input.notificationId);
      return { success: true };
    }),

  // Submit game stats and check achievements
  submitGameStats: protectedProcedure
    .input(z.object({
      // Kill counts
      dregKills: z.number().default(0),
      vandalKills: z.number().default(0),
      captainKills: z.number().default(0),
      thrallKills: z.number().default(0),
      acolyteKills: z.number().default(0),
      knightKills: z.number().default(0),
      goblinKills: z.number().default(0),
      hobgoblinKills: z.number().default(0),
      minotaurKills: z.number().default(0),
      // Boss kills
      ogreKills: z.number().default(0),
      servitorKills: z.number().default(0),
      hydraKills: z.number().default(0),
      // Flawless boss kills
      flawlessOgre: z.number().default(0),
      flawlessServitor: z.number().default(0),
      flawlessHydra: z.number().default(0),
      // Weapon kills
      autoRifleKills: z.number().default(0),
      handCannonKills: z.number().default(0),
      pulseRifleKills: z.number().default(0),
      rocketLauncherKills: z.number().default(0),
      // Game info
      guardianClass: z.enum(['titan', 'hunter', 'warlock']),
      score: z.number(),
      wave: z.number(),
      level: z.number(),
      won: z.boolean(),
      // Engrams collected
      commonEngrams: z.number().default(0),
      uncommonEngrams: z.number().default(0),
      rareEngrams: z.number().default(0),
      legendaryEngrams: z.number().default(0),
      exoticEngrams: z.number().default(0),
      // Abilities
      abilitiesUsed: z.number().default(0),
      supersUsed: z.number().default(0),
      // Level clears
      clearedCosmodrome: z.boolean().default(false),
      clearedEuropa: z.boolean().default(false),
      clearedDreamingCity: z.boolean().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.user.id;
      const stats = await db.getOrCreateTriumphStats(userId);
      
      // Calculate total kills
      const totalKillsThisGame = input.dregKills + input.vandalKills + input.captainKills +
        input.thrallKills + input.acolyteKills + input.knightKills +
        input.goblinKills + input.hobgoblinKills + input.minotaurKills +
        input.ogreKills + input.servitorKills + input.hydraKills;
      
      // Update stats
      const newStats = {
        totalKills: (stats.totalKills || 0) + totalKillsThisGame,
        dregKills: (stats.dregKills || 0) + input.dregKills,
        vandalKills: (stats.vandalKills || 0) + input.vandalKills,
        captainKills: (stats.captainKills || 0) + input.captainKills,
        thrallKills: (stats.thrallKills || 0) + input.thrallKills,
        acolyteKills: (stats.acolyteKills || 0) + input.acolyteKills,
        knightKills: (stats.knightKills || 0) + input.knightKills,
        goblinKills: (stats.goblinKills || 0) + input.goblinKills,
        hobgoblinKills: (stats.hobgoblinKills || 0) + input.hobgoblinKills,
        minotaurKills: (stats.minotaurKills || 0) + input.minotaurKills,
        ogreKills: (stats.ogreKills || 0) + input.ogreKills,
        servitorKills: (stats.servitorKills || 0) + input.servitorKills,
        hydraKills: (stats.hydraKills || 0) + input.hydraKills,
        flawlessOgre: (stats.flawlessOgre || 0) + input.flawlessOgre,
        flawlessServitor: (stats.flawlessServitor || 0) + input.flawlessServitor,
        flawlessHydra: (stats.flawlessHydra || 0) + input.flawlessHydra,
        autoRifleKills: (stats.autoRifleKills || 0) + input.autoRifleKills,
        handCannonKills: (stats.handCannonKills || 0) + input.handCannonKills,
        pulseRifleKills: (stats.pulseRifleKills || 0) + input.pulseRifleKills,
        rocketLauncherKills: (stats.rocketLauncherKills || 0) + input.rocketLauncherKills,
        gamesPlayed: (stats.gamesPlayed || 0) + 1,
        highestScore: Math.max(stats.highestScore || 0, input.score),
        totalScore: (stats.totalScore || 0) + input.score,
        highestWave: Math.max(stats.highestWave || 0, input.wave),
        highestLevel: Math.max(stats.highestLevel || 0, input.level),
        commonEngrams: (stats.commonEngrams || 0) + input.commonEngrams,
        uncommonEngrams: (stats.uncommonEngrams || 0) + input.uncommonEngrams,
        rareEngrams: (stats.rareEngrams || 0) + input.rareEngrams,
        legendaryEngrams: (stats.legendaryEngrams || 0) + input.legendaryEngrams,
        exoticEngrams: (stats.exoticEngrams || 0) + input.exoticEngrams,
        abilitiesUsed: (stats.abilitiesUsed || 0) + input.abilitiesUsed,
        supersUsed: (stats.supersUsed || 0) + input.supersUsed,
        cosmodromeClears: (stats.cosmodromeClears || 0) + (input.clearedCosmodrome ? 1 : 0),
        europaClears: (stats.europaClears || 0) + (input.clearedEuropa ? 1 : 0),
        dreamingCityClears: (stats.dreamingCityClears || 0) + (input.clearedDreamingCity ? 1 : 0),
        // Class stats - initialize all
        titanGamesPlayed: stats.titanGamesPlayed || 0,
        titanWins: stats.titanWins || 0,
        hunterGamesPlayed: stats.hunterGamesPlayed || 0,
        hunterWins: stats.hunterWins || 0,
        warlockGamesPlayed: stats.warlockGamesPlayed || 0,
        warlockWins: stats.warlockWins || 0,
      };
      
      // Update class-specific stats
      if (input.guardianClass === 'titan') {
        newStats.titanGamesPlayed = (stats.titanGamesPlayed || 0) + 1;
        if (input.won) newStats.titanWins = (stats.titanWins || 0) + 1;
      } else if (input.guardianClass === 'hunter') {
        newStats.hunterGamesPlayed = (stats.hunterGamesPlayed || 0) + 1;
        if (input.won) newStats.hunterWins = (stats.hunterWins || 0) + 1;
      } else if (input.guardianClass === 'warlock') {
        newStats.warlockGamesPlayed = (stats.warlockGamesPlayed || 0) + 1;
        if (input.won) newStats.warlockWins = (stats.warlockWins || 0) + 1;
      }
      
      await db.updateTriumphStats(userId, newStats);
      
      // Check all achievements
      const newlyCompleted: string[] = [];
      const updatedStats = { ...stats, ...newStats };
      
      for (const def of Object.values(ACHIEVEMENT_DEFINITIONS)) {
        const userAch = await db.getOrCreateAchievementProgress(userId, def.id);
        
        if (userAch.isCompleted) continue; // Already completed
        
        let currentValue = 0;
        if (def.statKey === 'special') {
          currentValue = calculateSpecialAchievementProgress(def.id, updatedStats as unknown as Record<string, number>);
        } else if (def.statKey && updatedStats[def.statKey as keyof typeof updatedStats] !== undefined) {
          currentValue = Number(updatedStats[def.statKey as keyof typeof updatedStats]) || 0;
        }
        
        // Update progress
        const isNowCompleted = currentValue >= def.targetValue;
        await db.updateAchievementProgress(userId, def.id, currentValue, isNowCompleted);
        
        if (isNowCompleted && !userAch.isCompleted) {
          await db.completeAchievement(userId, def.id, def.triumphPoints);
          newlyCompleted.push(def.id);
          
          // Award title if applicable
          if (def.rewardType === 'title' && def.rewardValue) {
            await db.addTitleToUser(userId, def.rewardValue);
          }
        }
      }
      
      return {
        success: true,
        newlyCompleted: newlyCompleted.map(id => {
          const def = ACHIEVEMENT_DEFINITIONS[id as keyof typeof ACHIEVEMENT_DEFINITIONS];
          return {
            ...def,
            tierColor: getAchievementTierColor(def.tier),
            categoryIcon: getAchievementCategoryIcon(def.category),
          };
        }),
      };
    }),
});

// Loadout router for saving weapon/class combinations
const loadoutRouter = router({
  // Get all loadouts for the current user
  list: protectedProcedure.query(async ({ ctx }) => {
    const loadouts = await db.getUserLoadouts(ctx.user.id);
    return loadouts;
  }),

  // Get the default loadout
  getDefault: protectedProcedure.query(async ({ ctx }) => {
    return db.getDefaultLoadout(ctx.user.id);
  }),

  // Get a specific loadout by ID
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const loadout = await db.getLoadoutById(input.id);
      if (!loadout || loadout.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Loadout not found" });
      }
      return loadout;
    }),

  // Create a new loadout
  create: protectedProcedure
    .input(z.object({
      name: z.string().min(1).max(64),
      guardianClass: z.enum(["titan", "hunter", "warlock"]),
      primaryWeapon: z.enum(["auto_rifle", "hand_cannon", "pulse_rifle", "rocket_launcher"]),
      iconColor: z.string().optional(),
      isDefault: z.boolean().optional(),
      slotNumber: z.number().min(1).max(5).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Check if user already has 10 loadouts (max limit)
      const existingLoadouts = await db.getUserLoadouts(ctx.user.id);
      if (existingLoadouts.length >= 10) {
        throw new TRPCError({ 
          code: "BAD_REQUEST", 
          message: "Maximum 10 loadouts allowed. Delete an existing loadout first." 
        });
      }

      // If this is the first loadout or marked as default, set it as default
      const shouldBeDefault = input.isDefault || existingLoadouts.length === 0;

      // If setting as default, clear other defaults first
      if (shouldBeDefault && existingLoadouts.length > 0) {
        await db.setDefaultLoadout(ctx.user.id, -1); // Clear all defaults
      }

      const loadoutId = await db.createLoadout({
        userId: ctx.user.id,
        name: input.name,
        guardianClass: input.guardianClass,
        primaryWeapon: input.primaryWeapon,
        iconColor: input.iconColor || getClassColor(input.guardianClass),
        isDefault: shouldBeDefault,
        slotNumber: input.slotNumber || null,
      });

      return { success: true, loadoutId };
    }),

  // Update an existing loadout
  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      name: z.string().min(1).max(64).optional(),
      guardianClass: z.enum(["titan", "hunter", "warlock"]).optional(),
      primaryWeapon: z.enum(["auto_rifle", "hand_cannon", "pulse_rifle", "rocket_launcher"]).optional(),
      iconColor: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const loadout = await db.getLoadoutById(input.id);
      if (!loadout || loadout.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Loadout not found" });
      }

      const updates: Record<string, unknown> = {};
      if (input.name) updates.name = input.name;
      if (input.guardianClass) updates.guardianClass = input.guardianClass;
      if (input.primaryWeapon) updates.primaryWeapon = input.primaryWeapon;
      if (input.iconColor) updates.iconColor = input.iconColor;

      await db.updateLoadout(input.id, updates);
      return { success: true };
    }),

  // Delete a loadout
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const loadout = await db.getLoadoutById(input.id);
      if (!loadout || loadout.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Loadout not found" });
      }

      await db.deleteLoadout(input.id);

      // If this was the default, set another loadout as default
      if (loadout.isDefault) {
        const remaining = await db.getUserLoadouts(ctx.user.id);
        if (remaining.length > 0) {
          await db.setDefaultLoadout(ctx.user.id, remaining[0].id);
        }
      }

      return { success: true };
    }),

  // Set a loadout as default
  setDefault: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const loadout = await db.getLoadoutById(input.id);
      if (!loadout || loadout.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Loadout not found" });
      }

      await db.setDefaultLoadout(ctx.user.id, input.id);
      return { success: true };
    }),

  // Assign a loadout to a quick-switch slot (1-5)
  assignSlot: protectedProcedure
    .input(z.object({
      loadoutId: z.number(),
      slotNumber: z.number().min(1).max(5),
    }))
    .mutation(async ({ ctx, input }) => {
      const loadout = await db.getLoadoutById(input.loadoutId);
      if (!loadout || loadout.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Loadout not found" });
      }

      await db.assignLoadoutSlot(input.loadoutId, input.slotNumber, ctx.user.id);
      return { success: true };
    }),

  // Record loadout usage (for stats)
  recordUsage: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const loadout = await db.getLoadoutById(input.id);
      if (!loadout || loadout.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Loadout not found" });
      }

      await db.incrementLoadoutUsage(input.id);
      return { success: true };
    }),
});

// Helper function to get class-specific colors
function getClassColor(guardianClass: string): string {
  switch (guardianClass) {
    case "titan": return "#f97316"; // Orange for Titans
    case "hunter": return "#06b6d4"; // Cyan for Hunters
    case "warlock": return "#a855f7"; // Purple for Warlocks
    default: return "#00d4aa"; // Teal default
  }
}

// Optimizer router for saving complete loadout builds
const optimizerRouter = router({
  // Get all optimizer builds for the current user
  list: protectedProcedure.query(async ({ ctx }) => {
    return db.getOptimizerBuildsByUser(ctx.user.id);
  }),

  // Get builds by activity type
  listByActivity: protectedProcedure
    .input(z.object({ activityType: z.enum(["pve", "pvp", "raid", "gambit", "dungeon", "gm"]) }))
    .query(async ({ ctx, input }) => {
      return db.getOptimizerBuildsByActivity(ctx.user.id, input.activityType);
    }),

  // Get favorite builds
  favorites: protectedProcedure.query(async ({ ctx }) => {
    return db.getFavoriteOptimizerBuilds(ctx.user.id);
  }),

  // Get a specific build by ID
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const build = await db.getOptimizerBuildById(input.id);
      if (!build || build.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Build not found" });
      }
      return build;
    }),

  // Create a new optimizer build
  create: protectedProcedure
    .input(z.object({
      name: z.string().min(1).max(128),
      description: z.string().optional(),
      activityType: z.enum(["pve", "pvp", "raid", "gambit", "dungeon", "gm"]),
      guardianClass: z.enum(["titan", "hunter", "warlock"]),
      kineticWeapon: z.object({
        name: z.string(),
        type: z.string(),
        tier: z.string(),
        perks: z.array(z.string()).optional(),
      }),
      energyWeapon: z.object({
        name: z.string(),
        type: z.string(),
        tier: z.string(),
        perks: z.array(z.string()).optional(),
      }),
      powerWeapon: z.object({
        name: z.string(),
        type: z.string(),
        tier: z.string(),
        perks: z.array(z.string()).optional(),
      }),
      exoticArmor: z.object({
        name: z.string(),
        slot: z.string(),
        description: z.string(),
      }).optional(),
      statPriorities: z.object({
        mobility: z.number().min(0).max(100),
        resilience: z.number().min(0).max(100),
        recovery: z.number().min(0).max(100),
        discipline: z.number().min(0).max(100),
        intellect: z.number().min(0).max(100),
        strength: z.number().min(0).max(100),
      }),
      mods: z.array(z.string()).optional(),
      subclass: z.object({
        name: z.string(),
        aspect: z.string(),
      }).optional(),
      isFavorite: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Check if user already has 20 builds (max limit)
      const existingBuilds = await db.getOptimizerBuildsByUser(ctx.user.id);
      if (existingBuilds.length >= 20) {
        throw new TRPCError({ 
          code: "BAD_REQUEST", 
          message: "Maximum 20 builds allowed. Delete an existing build first." 
        });
      }

      const build = await db.createOptimizerBuild({
        userId: ctx.user.id,
        name: input.name,
        description: input.description,
        activityType: input.activityType,
        guardianClass: input.guardianClass,
        kineticWeapon: input.kineticWeapon,
        energyWeapon: input.energyWeapon,
        powerWeapon: input.powerWeapon,
        exoticArmor: input.exoticArmor,
        statPriorities: input.statPriorities,
        mods: input.mods,
        subclass: input.subclass,
        isFavorite: input.isFavorite || false,
      });

      return { success: true, build };
    }),

  // Update an existing build
  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      name: z.string().min(1).max(128).optional(),
      description: z.string().optional(),
      activityType: z.enum(["pve", "pvp", "raid", "gambit", "dungeon", "gm"]).optional(),
      guardianClass: z.enum(["titan", "hunter", "warlock"]).optional(),
      kineticWeapon: z.object({
        name: z.string(),
        type: z.string(),
        tier: z.string(),
        perks: z.array(z.string()).optional(),
      }).optional(),
      energyWeapon: z.object({
        name: z.string(),
        type: z.string(),
        tier: z.string(),
        perks: z.array(z.string()).optional(),
      }).optional(),
      powerWeapon: z.object({
        name: z.string(),
        type: z.string(),
        tier: z.string(),
        perks: z.array(z.string()).optional(),
      }).optional(),
      exoticArmor: z.object({
        name: z.string(),
        slot: z.string(),
        description: z.string(),
      }).optional(),
      statPriorities: z.object({
        mobility: z.number().min(0).max(100),
        resilience: z.number().min(0).max(100),
        recovery: z.number().min(0).max(100),
        discipline: z.number().min(0).max(100),
        intellect: z.number().min(0).max(100),
        strength: z.number().min(0).max(100),
      }).optional(),
      mods: z.array(z.string()).optional(),
      subclass: z.object({
        name: z.string(),
        aspect: z.string(),
      }).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...updates } = input;
      const build = await db.updateOptimizerBuild(id, ctx.user.id, updates as any);
      if (!build) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Build not found" });
      }
      return { success: true, build };
    }),

  // Delete a build
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const deleted = await db.deleteOptimizerBuild(input.id, ctx.user.id);
      if (!deleted) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Build not found" });
      }
      return { success: true };
    }),

  // Toggle favorite status
  toggleFavorite: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const build = await db.toggleOptimizerBuildFavorite(input.id, ctx.user.id);
      if (!build) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Build not found" });
      }
      return { success: true, isFavorite: build.isFavorite };
    }),

  // Record build usage
  recordUsage: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const build = await db.getOptimizerBuildById(input.id);
      if (!build || build.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Build not found" });
      }
      await db.incrementOptimizerBuildUsage(input.id);
      return { success: true };
    }),
});

// Quiz router for lore trivia game
import { generateQuiz, getQuizCategories, getGhostCommentary, calculateRank, QuizQuestion, Difficulty, generateDailyChallenge, getTodayDateString, getDailyChallengeId, getLoreEntryById, getAllLoreEntries, getLoreEntriesByCategory } from "./quiz-generator";

const quizRouter = router({
  // Get quiz categories
  getCategories: publicProcedure.query(() => {
    return getQuizCategories();
  }),

  // Start a new quiz session
  startQuiz: protectedProcedure
    .input(z.object({
      difficulty: z.enum(["acolyte", "knight", "wizard"]).default("acolyte"),
      questionCount: z.number().min(5).max(25).default(10),
      categories: z.array(z.string()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Generate questions
      const questions = generateQuiz(input.questionCount, input.difficulty, input.categories);
      
      // Create session in database
      const session = await db.createQuizSession({
        userId: ctx.user.id,
        difficulty: input.difficulty,
        totalQuestions: input.questionCount,
      });
      
      return {
        sessionId: session.id,
        questions,
        difficulty: input.difficulty,
      };
    }),

  // Submit an answer
  submitAnswer: protectedProcedure
    .input(z.object({
      sessionId: z.number(),
      questionNumber: z.number(),
      loreEntryId: z.string(),
      category: z.string(),
      questionType: z.enum(["multiple_choice", "true_false", "fill_blank"]),
      questionText: z.string(),
      correctAnswer: z.string(),
      userAnswer: z.string(),
      points: z.number(),
      timeSpent: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Check if answer is correct
      const isCorrect = input.userAnswer.toLowerCase().trim() === input.correctAnswer.toLowerCase().trim();
      const pointsEarned = isCorrect ? input.points : 0;
      
      // Save answer
      await db.saveQuizAnswer({
        sessionId: input.sessionId,
        questionNumber: input.questionNumber,
        loreEntryId: input.loreEntryId,
        category: input.category,
        questionType: input.questionType,
        questionText: input.questionText,
        correctAnswer: input.correctAnswer,
        userAnswer: input.userAnswer,
        isCorrect,
        pointsEarned,
        timeSpentSeconds: input.timeSpent || 0,
        answeredAt: new Date(),
      });
      
      // Update session score
      const session = await db.getQuizSession(input.sessionId);
      if (session) {
        await db.updateQuizSession(input.sessionId, {
          correctAnswers: session.correctAnswers + (isCorrect ? 1 : 0),
          score: session.score + pointsEarned,
        });
      }
      
      return {
        isCorrect,
        pointsEarned,
        correctAnswer: input.correctAnswer,
      };
    }),

  // Complete a quiz session
  completeQuiz: protectedProcedure
    .input(z.object({
      sessionId: z.number(),
      timeSpent: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const session = await db.getQuizSession(input.sessionId);
      if (!session) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Quiz session not found" });
      }
      
      // Get all answers for category breakdown
      const answers = await db.getSessionAnswers(input.sessionId);
      const categoryCorrect: Record<string, number> = {};
      answers.forEach(a => {
        if (a.isCorrect) {
          categoryCorrect[a.category] = (categoryCorrect[a.category] || 0) + 1;
        }
      });
      
      // Update session as completed
      await db.updateQuizSession(input.sessionId, {
        status: "completed",
        completedAt: new Date(),
        timeSpentSeconds: input.timeSpent || 0,
      });
      
      // Update user stats
      const stats = await db.updateQuizStats(
        ctx.user.id,
        session.totalQuestions,
        session.correctAnswers,
        session.score,
        session.difficulty,
        categoryCorrect
      );
      
      // Get Ghost commentary
      const commentary = getGhostCommentary(
        session.correctAnswers,
        session.totalQuestions,
        session.difficulty
      );
      
      return {
        score: session.score,
        correctAnswers: session.correctAnswers,
        totalQuestions: session.totalQuestions,
        accuracy: ((session.correctAnswers / session.totalQuestions) * 100).toFixed(1),
        ghostCommentary: commentary,
        newRank: stats.rank,
        totalScore: stats.totalScore,
        streak: stats.currentStreak,
      };
    }),

  // Get user's quiz stats
  getStats: protectedProcedure.query(async ({ ctx }) => {
    return db.getOrCreateQuizStats(ctx.user.id);
  }),

  // Get leaderboard
  getLeaderboard: publicProcedure
    .input(z.object({ limit: z.number().min(1).max(100).default(10) }).optional())
    .query(async ({ input }) => {
      return db.getQuizLeaderboard(input?.limit || 10);
    }),

  // Get user's quiz history
  getHistory: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(50).default(10) }).optional())
    .query(async ({ ctx, input }) => {
      return db.getUserQuizHistory(ctx.user.id, input?.limit || 10);
    }),

  // ==================== Daily Challenge Endpoints ====================

  // Get today's daily challenge
  getDailyChallenge: protectedProcedure.query(async ({ ctx }) => {
    const dateStr = getTodayDateString();
    const challengeId = getDailyChallengeId(dateStr);
    
    // Check if user already completed today's challenge
    const completed = await db.hasCompletedDailyChallenge(ctx.user.id, dateStr);
    const existingCompletion = completed ? await db.getDailyChallengeCompletion(ctx.user.id, dateStr) : null;
    
    // Generate the daily challenge (same for all users)
    const challenge = generateDailyChallenge(dateStr);
    
    return {
      challengeId,
      date: dateStr,
      questions: challenge.questions,
      difficulty: challenge.difficulty,
      timeLimit: challenge.timeLimit,
      alreadyCompleted: completed,
      previousScore: existingCompletion?.score || null,
      previousCorrect: existingCompletion?.correctAnswers || null,
    };
  }),

  // Submit daily challenge results
  submitDailyChallenge: protectedProcedure
    .input(z.object({
      score: z.number(),
      correctAnswers: z.number(),
      totalQuestions: z.number(),
      timeSpent: z.number(),
    }))
    .mutation(async ({ ctx, input }) => {
      const dateStr = getTodayDateString();
      
      // Check if already completed
      const alreadyCompleted = await db.hasCompletedDailyChallenge(ctx.user.id, dateStr);
      if (alreadyCompleted) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "You have already completed today's daily challenge",
        });
      }
      
      // Save completion
      await db.saveDailyChallengeCompletion({
        userId: ctx.user.id,
        challengeDate: dateStr,
        score: input.score,
        correctAnswers: input.correctAnswers,
        totalQuestions: input.totalQuestions,
        timeSpent: input.timeSpent,
      });
      
      // Update leaderboard
      await db.updateDailyChallengeLeaderboard({
        userId: ctx.user.id,
        userName: ctx.user.name || "Guardian",
        challengeDate: dateStr,
        score: input.score,
        correctAnswers: input.correctAnswers,
        timeSpent: input.timeSpent,
      });
      
      // Get user's rank
      const rank = await db.getUserDailyChallengeRank(ctx.user.id, dateStr);
      const participantCount = await db.getDailyChallengeParticipantCount(dateStr);
      
      // Get Ghost commentary
      const challenge = generateDailyChallenge(dateStr);
      const commentary = getGhostCommentary(
        input.correctAnswers,
        input.totalQuestions,
        challenge.difficulty
      );
      
      return {
        success: true,
        rank,
        totalParticipants: participantCount,
        ghostCommentary: commentary,
      };
    }),

  // Get daily challenge leaderboard
  getDailyChallengeLeaderboard: publicProcedure
    .input(z.object({
      date: z.string().optional(),
      limit: z.number().min(1).max(100).default(10),
    }).optional())
    .query(async ({ input }) => {
      const dateStr = input?.date || getTodayDateString();
      const leaderboard = await db.getDailyChallengeLeaderboard(dateStr, input?.limit || 10);
      const participantCount = await db.getDailyChallengeParticipantCount(dateStr);
      
      return {
        date: dateStr,
        leaderboard,
        totalParticipants: participantCount,
      };
    }),

  // ==================== Lore Deep Link Endpoints ====================

  // Get a specific lore entry by ID
  getLoreEntry: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(({ input }) => {
      const entry = getLoreEntryById(input.id);
      if (!entry) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Lore entry not found",
        });
      }
      return entry;
    }),

  // Get all lore entries (for browsing)
  getAllLoreEntries: publicProcedure
    .input(z.object({
      category: z.string().optional(),
      limit: z.number().min(1).max(500).default(100),
    }).optional())
    .query(({ input }) => {
      if (input?.category) {
        return getLoreEntriesByCategory(input.category).slice(0, input.limit);
      }
      return getAllLoreEntries().slice(0, input?.limit || 100);
    }),

  // Get lore categories with counts
  getLoreCategories: publicProcedure.query(() => {
    const entries = getAllLoreEntries();
    const categoryCounts: Record<string, number> = {};
    
    for (const entry of entries) {
      categoryCounts[entry.category] = (categoryCounts[entry.category] || 0) + 1;
    }
    
    return Object.entries(categoryCounts).map(([name, count]) => ({
      name,
      count,
    })).sort((a, b) => b.count - a.count);
  }),
});

// Goals router for K/D targets and performance tracking
const goalsRouter = router({
  // Get all user goals
  list: protectedProcedure.query(async ({ ctx }) => {
    return db.getUserGoals(ctx.user.id);
  }),

  // Get active goals only
  active: protectedProcedure.query(async ({ ctx }) => {
    return db.getActiveUserGoals(ctx.user.id);
  }),

  // Create a new goal
  create: protectedProcedure
    .input(z.object({
      goalType: z.enum(["kd", "win_rate", "kills_per_game", "win_streak"]),
      targetValue: z.number().positive(),
      timePeriod: z.enum(["weekly", "monthly", "season", "all_time"]).default("weekly"),
    }))
    .mutation(async ({ ctx, input }) => {
      return db.createUserGoal({
        userId: ctx.user.id,
        goalType: input.goalType,
        targetValue: input.targetValue.toString(),
        timePeriod: input.timePeriod,
        currentValue: "0",
        milestonesReached: JSON.stringify([]),
      });
    }),

  // Update goal progress (called when matches are fetched)
  updateProgress: protectedProcedure
    .input(z.object({
      goalId: z.number(),
      currentValue: z.number(),
    }))
    .mutation(async ({ ctx, input }) => {
      const goal = await db.getUserGoalById(input.goalId);
      if (!goal || goal.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Goal not found" });
      }

      const targetValue = parseFloat(goal.targetValue);
      const progress = (input.currentValue / targetValue) * 100;
      
      // Calculate milestones reached
      const existingMilestones = JSON.parse((goal.milestonesReached as string) || "[]") as number[];
      const milestones = [25, 50, 75, 100];
      const newMilestones = milestones.filter(m => progress >= m && !existingMilestones.includes(m));
      const allMilestones = [...existingMilestones, ...newMilestones];

      // Check if goal is completed
      if (progress >= 100 && !goal.isCompleted) {
        return db.completeUserGoal(input.goalId, ctx.user.id);
      }

      return db.updateGoalProgress(
        input.goalId, 
        ctx.user.id, 
        input.currentValue.toString(),
        allMilestones
      );
    }),

  // Delete a goal
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const success = await db.deleteUserGoal(input.id, ctx.user.id);
      if (!success) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Goal not found" });
      }
      return { success: true };
    }),

  // Calculate current stats from recent matches
  calculateStats: protectedProcedure.query(async ({ ctx }) => {
    const matches = await db.getBungieMatches(ctx.user.id, 50);
    
    if (matches.length === 0) {
      return {
        avgKd: 0,
        winRate: 0,
        avgKillsPerGame: 0,
        currentWinStreak: 0,
        totalMatches: 0,
      };
    }

    const totalKills = matches.reduce((sum: number, m) => sum + (m.kills || 0), 0);
    const totalDeaths = matches.reduce((sum: number, m) => sum + (m.deaths || 0), 0);
    const wins = matches.filter((m) => m.standing === 0).length;
    
    // Calculate current win streak
    let currentWinStreak = 0;
    for (const match of matches) {
      if (match.standing === 0) {
        currentWinStreak++;
      } else {
        break;
      }
    }

    return {
      avgKd: totalDeaths > 0 ? totalKills / totalDeaths : totalKills,
      winRate: (wins / matches.length) * 100,
      avgKillsPerGame: totalKills / matches.length,
      currentWinStreak,
      totalMatches: matches.length,
    };
  }),

  // Get completed (archived) goals
  completed: protectedProcedure.query(async ({ ctx }) => {
    return db.getCompletedUserGoals(ctx.user.id);
  }),

  // Get current Destiny 2 season info
  currentSeason: publicProcedure.query(() => {
    // Destiny 2 Season 24 (Season of the Wish) started Dec 5, 2023
    // Seasons typically last ~3 months
    const seasons = [
      { id: 24, name: "Season of the Wish", start: new Date("2023-12-05"), end: new Date("2024-02-27") },
      { id: 25, name: "Episode: Echoes", start: new Date("2024-06-04"), end: new Date("2024-10-08") },
      { id: 26, name: "Episode: Revenant", start: new Date("2024-10-08"), end: new Date("2025-02-04") },
      { id: 27, name: "Episode: Heresy", start: new Date("2025-02-04"), end: new Date("2025-06-03") },
    ];
    
    const now = new Date();
    const currentSeason = seasons.find(s => now >= s.start && now <= s.end) || seasons[seasons.length - 1];
    const nextSeason = seasons.find(s => s.id === currentSeason.id + 1);
    
    const daysRemaining = currentSeason.end 
      ? Math.max(0, Math.ceil((currentSeason.end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
      : null;
    
    return {
      id: currentSeason.id,
      name: currentSeason.name,
      startDate: currentSeason.start.toISOString(),
      endDate: currentSeason.end?.toISOString() || null,
      daysRemaining,
      nextSeason: nextSeason ? {
        id: nextSeason.id,
        name: nextSeason.name,
        startDate: nextSeason.start.toISOString(),
      } : null,
    };
  }),

  // Archive all active goals for seasonal reset
  seasonalReset: protectedProcedure
    .input(z.object({
      season: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      const archivedCount = await db.archiveActiveGoals(ctx.user.id, input.season);
      return {
        success: true,
        archivedCount,
        message: `Archived ${archivedCount} goals for ${input.season}`,
      };
    }),
});

export const appRouter = router({
  system: systemRouter,
  publicStats: publicStatsRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  extrahop: extrahopRouter,
  lore: loreRouter,
  game: gameRouter,
  notifications: notificationsRouter,
  voice: voiceRouter,
  crucible: crucibleRouter,
  achievements: achievementsRouter,
  bungie: bungieRouter,
  loadout: loadoutRouter,
  optimizer: optimizerRouter,
  goals: goalsRouter,
  quiz: quizRouter,
});

export type AppRouter = typeof appRouter;
