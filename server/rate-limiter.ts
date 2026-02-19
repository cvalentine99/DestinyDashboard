/**
 * In-memory per-user rate limiter using sliding window counters.
 * Designed for protecting expensive operations (LLM calls, external API calls).
 * 
 * Each limiter tracks request counts per user within a configurable time window.
 * Old entries are automatically pruned on each check to prevent memory growth.
 */

import { TRPCError } from "@trpc/server";

export interface RateLimitConfig {
  /** Maximum number of requests allowed within the window */
  maxRequests: number;
  /** Time window in milliseconds */
  windowMs: number;
  /** Human-readable name for error messages */
  name: string;
}

interface UserWindow {
  timestamps: number[];
}

export class RateLimiter {
  private windows: Map<number, UserWindow> = new Map();
  private config: RateLimitConfig;
  private cleanupInterval: ReturnType<typeof setInterval> | null = null;

  constructor(config: RateLimitConfig) {
    this.config = config;
    // Periodic cleanup every 5 minutes to prevent memory leaks from inactive users
    this.cleanupInterval = setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  /**
   * Check if a user can make a request. If allowed, records the request.
   * @returns { allowed: true } or { allowed: false, retryAfterMs, remaining }
   */
  check(userId: number): { allowed: true; remaining: number } | { allowed: false; remaining: 0; retryAfterMs: number } {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;

    let window = this.windows.get(userId);
    if (!window) {
      window = { timestamps: [] };
      this.windows.set(userId, window);
    }

    // Prune expired timestamps
    window.timestamps = window.timestamps.filter(t => t > windowStart);

    if (window.timestamps.length >= this.config.maxRequests) {
      // Rate limited — calculate when the oldest request in the window expires
      const oldestInWindow = window.timestamps[0];
      const retryAfterMs = oldestInWindow + this.config.windowMs - now;
      return { allowed: false, remaining: 0, retryAfterMs: Math.max(retryAfterMs, 1000) };
    }

    // Allowed — record this request
    window.timestamps.push(now);
    const remaining = this.config.maxRequests - window.timestamps.length;
    return { allowed: true, remaining };
  }

  /**
   * Get current usage for a user without consuming a request.
   */
  peek(userId: number): { used: number; remaining: number; windowMs: number } {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;
    const window = this.windows.get(userId);
    
    if (!window) {
      return { used: 0, remaining: this.config.maxRequests, windowMs: this.config.windowMs };
    }

    const activeCount = window.timestamps.filter(t => t > windowStart).length;
    return {
      used: activeCount,
      remaining: Math.max(0, this.config.maxRequests - activeCount),
      windowMs: this.config.windowMs,
    };
  }

  /**
   * Remove stale entries for users with no recent activity.
   */
  private cleanup(): void {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;

    const entries = Array.from(this.windows.entries());
    for (const [userId, window] of entries) {
      window.timestamps = window.timestamps.filter((t: number) => t > windowStart);
      if (window.timestamps.length === 0) {
        this.windows.delete(userId);
      }
    }
  }

  /**
   * Destroy the limiter and clear the cleanup interval.
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.windows.clear();
  }

  /** Get the config for this limiter (useful for tests/logging) */
  getConfig(): Readonly<RateLimitConfig> {
    return { ...this.config };
  }
}

// ============================================================================
// PRE-CONFIGURED LIMITERS FOR THE APPLICATION
// ============================================================================

/**
 * LLM Chat Rate Limiter
 * 10 requests per minute per user — protects against LLM abuse.
 * LLM calls are expensive (~$0.01-0.05 each), so this is conservative.
 */
export const llmChatLimiter = new RateLimiter({
  maxRequests: 10,
  windowMs: 60 * 1000, // 1 minute
  name: "Ghost Lore Chat",
});

/**
 * LLM Voice Query Rate Limiter
 * 5 requests per minute per user — voice queries are even more expensive
 * (transcription + LLM call).
 */
export const llmVoiceLimiter = new RateLimiter({
  maxRequests: 5,
  windowMs: 60 * 1000, // 1 minute
  name: "Ghost Voice Query",
});

/**
 * Bungie API Rate Limiter
 * 25 requests per minute per user — Bungie enforces ~25 req/sec globally,
 * but we limit per-user to prevent a single user from exhausting the key.
 */
export const bungieApiLimiter = new RateLimiter({
  maxRequests: 25,
  windowMs: 60 * 1000, // 1 minute
  name: "Bungie API",
});

/**
 * ExtraHop API Rate Limiter
 * 30 requests per minute per user — ExtraHop appliances can handle more,
 * but we limit to prevent overwhelming a single appliance.
 */
export const extrahopApiLimiter = new RateLimiter({
  maxRequests: 30,
  windowMs: 60 * 1000, // 1 minute
  name: "ExtraHop API",
});

/**
 * Helper to enforce rate limiting inside a tRPC procedure.
 * Throws a TRPCError with code TOO_MANY_REQUESTS if the limit is exceeded.
 */
export function enforceRateLimit(limiter: RateLimiter, userId: number): void {
  const result = limiter.check(userId);
  if (!result.allowed) {
    const config = limiter.getConfig();
    const retrySeconds = Math.ceil(result.retryAfterMs / 1000);
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: `Rate limit exceeded for ${config.name}. You've made too many requests. Please wait ${retrySeconds} seconds before trying again, Guardian.`,
    });
  }
}
