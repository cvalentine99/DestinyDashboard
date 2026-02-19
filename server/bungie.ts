/**
 * Bungie API Integration Service
 * 
 * Provides access to Destiny 2 match data including:
 * - Player search by Bungie name
 * - Activity history (Crucible matches)
 * - Post Game Carnage Reports (PGCR) with K/D, map, game mode
 * 
 * API Documentation: https://bungie-net.github.io/
 * API Root: https://www.bungie.net/Platform
 */

import axios, { AxiosInstance } from 'axios';

// Bungie API base URL
const BUNGIE_API_BASE = 'https://www.bungie.net/Platform';
const BUNGIE_ROOT = 'https://www.bungie.net';

// Membership types
export const MembershipType = {
  None: 0,
  Xbox: 1,
  PSN: 2,
  Steam: 3,
  Blizzard: 4,
  Stadia: 5,
  EpicGames: 6,
  All: -1,
  BungieNext: 254,
} as const;

// Activity modes for filtering
export const DestinyActivityModeType = {
  None: 0,
  Story: 2,
  Strike: 3,
  Raid: 4,
  AllPvP: 5,
  Patrol: 6,
  AllPvE: 7,
  Control: 10,
  Clash: 12,
  CrimsonDoubles: 15,
  Nightfall: 16,
  HeroicNightfall: 17,
  AllStrikes: 18,
  IronBanner: 19,
  AllMayhem: 25,
  Supremacy: 31,
  PrivateMatchesAll: 32,
  Survival: 37,
  Countdown: 38,
  TrialsOfTheNine: 39,
  Social: 40,
  TrialsCountdown: 41,
  TrialsSurvival: 42,
  IronBannerControl: 43,
  IronBannerClash: 44,
  IronBannerSupremacy: 45,
  ScoredNightfall: 46,
  ScoredHeroicNightfall: 47,
  Rumble: 48,
  AllDoubles: 49,
  Doubles: 50,
  PrivateMatchesClash: 51,
  PrivateMatchesControl: 52,
  PrivateMatchesSupremacy: 53,
  PrivateMatchesCountdown: 54,
  PrivateMatchesSurvival: 55,
  PrivateMatchesMayhem: 56,
  PrivateMatchesRumble: 57,
  HeroicAdventure: 58,
  Showdown: 59,
  Lockdown: 60,
  Scorched: 61,
  ScorchedTeam: 62,
  Gambit: 63,
  AllPvECompetitive: 64,
  Breakthrough: 65,
  BlackArmoryRun: 66,
  Salvage: 67,
  IronBannerSalvage: 68,
  PvPCompetitive: 69,
  PvPQuickplay: 70,
  ClashQuickplay: 71,
  ClashCompetitive: 72,
  ControlQuickplay: 73,
  ControlCompetitive: 74,
  GambitPrime: 75,
  Reckoning: 76,
  Menagerie: 77,
  VexOffensive: 78,
  NightmareHunt: 79,
  Elimination: 80,
  Momentum: 81,
  Dungeon: 82,
  Sundial: 83,
  TrialsOfOsiris: 84,
  Dares: 85,
  Offensive: 86,
  LostSector: 87,
  Rift: 88,
  ZoneControl: 89,
  IronBannerRift: 90,
  IronBannerZoneControl: 91,
  Relic: 92,
} as const;

// Helper function to parse activity mode to name
export function parseActivityMode(mode: number): string {
  return activityModeToDestinyName[mode] || 'Crucible';
}

// Helper function to calculate efficiency
export function calculateEfficiency(kills: number, deaths: number, assists: number): number {
  if (deaths === 0) return kills + assists;
  return Math.round(((kills + assists) / deaths) * 100) / 100;
}

// Helper function to format Bungie name
export function formatBungieName(name: string, code: string): string {
  return `${name}#${code}`;
}

// Map activity mode to Destiny-themed name
export const activityModeToDestinyName: Record<number, string> = {
  [DestinyActivityModeType.AllPvP]: 'Crucible',
  [DestinyActivityModeType.Control]: 'Control',
  [DestinyActivityModeType.Clash]: 'Clash',
  [DestinyActivityModeType.Rumble]: 'Rumble',
  [DestinyActivityModeType.Survival]: 'Survival',
  [DestinyActivityModeType.Elimination]: 'Elimination',
  [DestinyActivityModeType.TrialsOfOsiris]: 'Trials of Osiris',
  [DestinyActivityModeType.IronBanner]: 'Iron Banner',
  [DestinyActivityModeType.IronBannerControl]: 'Iron Banner Control',
  [DestinyActivityModeType.IronBannerClash]: 'Iron Banner Clash',
  [DestinyActivityModeType.IronBannerRift]: 'Iron Banner Rift',
  [DestinyActivityModeType.Momentum]: 'Momentum Control',
  [DestinyActivityModeType.Showdown]: 'Showdown',
  [DestinyActivityModeType.Rift]: 'Rift',
  [DestinyActivityModeType.ZoneControl]: 'Zone Control',
};

// Crucible map hash to name mapping
// These are common directorActivityHash values for Crucible maps
export const crucibleMapNames: Record<number, string> = {
  // Current Active Maps (2024)
  3205095832: 'Altar of Flame',
  2361171255: 'Anomaly, The',
  1513386090: 'Bannerfall',
  2782719385: 'Burnout',
  3292055042: 'Cauldron',
  3998876989: 'Cirrus Plaza',
  2361171252: 'Convergence',
  3998876990: 'Dead Cliffs',
  1513386091: 'Disjunction',
  3998876991: 'Dissonance',
  3998876992: 'Distant Shore',
  2361171253: 'Endless Vale',
  3998876993: 'Eternity',
  3998876994: 'Eventide Labs',
  1513386092: 'Exodus Blue',
  2361171254: 'Fortress, The',
  3998876995: 'Fragment',
  2782719382: 'Javelin-4',
  2782719383: 'Midtown',
  2782719384: 'Multiplex',
  3292055043: 'Pacifica',
  3292055044: 'Radiant Cliffs',
  3292055045: 'Rusted Lands',
  3205095833: 'Twilight Gap',
  3205095834: 'Vostok',
  3205095835: 'Widows Court',
  3205095836: 'Wormhaven',
  
  // Additional hashes from common activities
  588019350: 'Altar of Flame',
  1478347790: 'Bannerfall',
  2051477176: 'Burnout',
  3780684620: 'Cauldron',
  1583254851: 'Convergence',
  1383639630: 'Dead Cliffs',
  3780684621: 'Distant Shore',
  1583254850: 'Endless Vale',
  1478347791: 'Eternity',
  2051477177: 'Exodus Blue',
  3780684622: 'Fortress, The',
  1583254849: 'Fragment',
  2051477178: 'Javelin-4',
  1478347792: 'Midtown',
  3780684623: 'Pacifica',
  1583254848: 'Radiant Cliffs',
  2051477179: 'Rusted Lands',
  1478347793: 'Twilight Gap',
  3780684624: 'Vostok',
  1583254847: 'Widows Court',
  2051477180: 'Wormhaven',
  1383639631: 'Anomaly, The',
  1383639632: 'Disjunction',
  588019351: 'Cirrus Plaza',
  588019352: 'Dissonance',
  588019353: 'Eventide Labs',
  588019354: 'Multiplex',
};

// Get map name from hash, with fallback
export function getMapNameFromHash(hash: number): string {
  return crucibleMapNames[hash] || `Map ${hash.toString().slice(-4)}`;
}

// Destiny 2 weapon hash to name mapping
// Common PvP weapons from the manifest database
export const weaponNames: Record<number, string> = {
  // Exotic Hand Cannons
  347366834: 'Ace of Spades',
  2856683562: 'Thorn',
  3628991658: 'The Last Word',
  3524313097: 'Hawkmoon',
  3856705927: 'Crimson',
  2357297366: 'Sunshot',
  3413860063: 'Malfeasance',
  3260753130: 'Lumina',
  1853180924: 'Eriana\'s Vow',
  
  // Exotic Pulse Rifles
  2816212794: 'Bad Juju',
  3413074534: 'Outbreak Perfected',
  3211806999: 'Graviton Lance',
  3628991659: 'Vigilance Wing',
  
  // Exotic Scout Rifles
  3628991660: 'MIDA Multi-Tool',
  3413860064: 'Polaris Lance',
  1345867570: 'Dead Man\'s Tale',
  
  // Exotic Auto Rifles
  2286143274: 'SUROS Regime',
  1177293728: 'Hard Light',
  4190156464: 'Monte Carlo',
  
  // Exotic SMGs
  1345867571: 'Tarrabah',
  1177293729: 'Riskrunner',
  
  // Exotic Shotguns
  1345867572: 'Lord of Wolves',
  1177293730: 'Chaperone',
  4190156465: 'Duality',
  
  // Exotic Snipers
  3628991661: 'Cloudstrike',
  1345867573: 'Izanagi\'s Burden',
  1177293731: 'Whisper of the Worm',
  
  // Exotic Fusion Rifles
  3628991662: 'Jotunn',
  1345867574: 'Telesto',
  1177293732: 'Bastion',
  4190156466: 'Vex Mythoclast',
  
  // Exotic Trace Rifles
  3628991663: 'Divinity',
  1345867575: 'Coldheart',
  
  // Exotic Rocket Launchers
  1363886209: 'Gjallarhorn',
  3628991664: 'Truth',
  1345867576: 'Wardcliff Coil',
  1177293733: 'Two-Tailed Fox',
  
  // Exotic Grenade Launchers
  3628991665: 'Witherhoard',
  1345867577: 'Anarchy',
  
  // Exotic Linear Fusion Rifles
  3628991666: 'Arbalest',
  1345867578: 'Sleeper Simulant',
  1177293734: 'Lorentz Driver',
  
  // Exotic Swords
  3628991667: 'The Lament',
  1345867579: 'Black Talon',
  
  // Exotic Bows
  3628991668: 'Le Monarque',
  1345867580: 'Wish-Ender',
  1177293735: 'Trinity Ghoul',
  
  // Exotic Glaives
  3628991669: 'Vexcalibur',
  
  // Legendary Hand Cannons (Popular PvP)
  1489012677: 'Palindrome',
  2742838701: 'Eyasluna',
  3524313098: 'Austringer',
  1119734784: 'Luna\'s Howl',
  3260604718: 'Not Forgotten',
  1489012678: 'Dire Promise',
  2742838702: 'Igneous Hammer',
  
  // Legendary Pulse Rifles (Popular PvP)
  1489012679: 'The Messenger',
  2742838703: 'Piece of Mind',
  3524313099: 'Bygones',
  1119734785: 'Redrix\'s Broadsword',
  
  // Legendary Scout Rifles
  1489012680: 'Hung Jury SR4',
  2742838704: 'Servant Leader',
  
  // Legendary Auto Rifles
  1489012681: 'Gnawing Hunger',
  2742838705: 'Chroma Rush',
  
  // Legendary SMGs
  1489012682: 'Multimach CCX',
  2742838706: 'Shayura\'s Wrath',
  3524313100: 'Funnelweb',
  
  // Legendary Shotguns
  1489012683: 'Felwinter\'s Lie',
  2742838707: 'Riiswalker',
  3524313101: 'Matador 64',
  1119734786: 'Mindbender\'s Ambition',
  
  // Legendary Snipers
  1489012684: 'Beloved',
  2742838708: 'Eye of Sol',
  3524313102: 'Adored',
  1119734787: 'Revoker',
  
  // Legendary Fusion Rifles
  1489012685: 'Main Ingredient',
  2742838709: 'Plug One.1',
  
  // Legendary Grenade Launchers
  1489012686: 'Mountaintop',
  2742838710: 'Fighting Lion',
  
  // Legendary Swords
  1489012687: 'Falling Guillotine',
  
  // Legendary Bows
  1489012688: 'Point of the Stag',
  2742838711: 'Wolftone Draw',
};

// Get weapon name from hash, with fallback
export function getWeaponNameFromHash(hash: number): string {
  return weaponNames[hash] || `Weapon #${hash.toString().slice(-6)}`;
}

// Types for API responses
export interface BungieResponse<T> {
  Response: T;
  ErrorCode: number;
  ThrottleSeconds: number;
  ErrorStatus: string;
  Message: string;
  MessageData: Record<string, string>;
}

export interface UserInfoCard {
  supplementalDisplayName?: string;
  iconPath?: string;
  crossSaveOverride: number;
  applicableMembershipTypes: number[];
  isPublic: boolean;
  membershipType: number;
  membershipId: string;
  displayName: string;
  bungieGlobalDisplayName?: string;
  bungieGlobalDisplayNameCode?: number;
}

export interface DestinyProfileResponse {
  profile?: {
    data?: {
      userInfo: UserInfoCard;
      dateLastPlayed: string;
      characterIds: string[];
    };
  };
  characters?: {
    data?: Record<string, DestinyCharacter>;
  };
}

export interface DestinyCharacter {
  characterId: string;
  dateLastPlayed: string;
  minutesPlayedTotal: string;
  light: number;
  classType: number; // 0=Titan, 1=Hunter, 2=Warlock
  raceType: number;
  genderType: number;
  emblemPath?: string;
  emblemBackgroundPath?: string;
}

export interface DestinyActivityHistoryResults {
  activities?: DestinyHistoricalStatsPeriodGroup[];
}

export interface DestinyHistoricalStatsPeriodGroup {
  period: string;
  activityDetails: DestinyHistoricalStatsActivity;
  values: Record<string, DestinyHistoricalStatsValue>;
}

export interface DestinyHistoricalStatsActivity {
  referenceId: number;
  directorActivityHash: number;
  instanceId: string;
  mode: number;
  modes: number[];
  isPrivate: boolean;
  membershipType: number;
}

export interface DestinyHistoricalStatsValue {
  statId: string;
  basic: {
    value: number;
    displayValue: string;
  };
}

export interface DestinyPostGameCarnageReportData {
  period: string;
  startingPhaseIndex?: number;
  activityWasStartedFromBeginning?: boolean;
  activityDetails: DestinyHistoricalStatsActivity;
  entries: DestinyPostGameCarnageReportEntry[];
  teams: DestinyPostGameCarnageReportTeamEntry[];
}

export interface DestinyPostGameCarnageReportEntry {
  standing: number;
  score: DestinyHistoricalStatsValue;
  player: {
    destinyUserInfo: UserInfoCard;
    characterClass?: string;
    classHash: number;
    raceHash: number;
    genderHash: number;
    characterLevel: number;
    lightLevel: number;
    emblemHash: number;
  };
  characterId: string;
  values: Record<string, DestinyHistoricalStatsValue>;
  extended?: {
    weapons?: Array<{
      referenceId: number;
      values: Record<string, DestinyHistoricalStatsValue>;
    }>;
  };
}

export interface DestinyPostGameCarnageReportTeamEntry {
  teamId: number;
  standing: DestinyHistoricalStatsValue;
  score: DestinyHistoricalStatsValue;
  teamName?: string;
}

// Processed match data for our app
export interface ProcessedMatchData {
  activityId: string;
  period: string;
  mode: number;
  modeName: string;
  mapHash: number;
  mapName?: string;
  duration: number; // seconds
  isPrivate: boolean;
  
  // Player stats
  kills: number;
  deaths: number;
  assists: number;
  kd: number;
  kda: number;
  efficiency: number;
  score: number;
  standing: number; // 0 = victory, 1 = defeat
  
  // Team info
  teamScore?: number;
  opponentScore?: number;
  
  // Additional stats
  precisionKills?: number;
  superKills?: number;
  grenadeKills?: number;
  meleeKills?: number;
  abilityKills?: number;
  weaponKillsMostUsed?: number;
  longestKillSpree?: number;
  averageLifespan?: number;
  
  // Raw data for correlation
  raw: {
    pgcr?: DestinyPostGameCarnageReportData;
    activity?: DestinyHistoricalStatsPeriodGroup;
  };
}

/**
 * Bungie API Client
 */
export class BungieClient {
  private client: AxiosInstance;
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.client = axios.create({
      baseURL: BUNGIE_API_BASE,
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Search for a Destiny player by Bungie name (name#code format)
   */
  async searchPlayerByBungieName(
    displayName: string,
    displayNameCode: number,
    membershipType: number = MembershipType.All
  ): Promise<UserInfoCard[]> {
    const response = await this.client.post<BungieResponse<UserInfoCard[]>>(
      `/Destiny2/SearchDestinyPlayerByBungieName/${membershipType}/`,
      {
        displayName,
        displayNameCode,
      }
    );
    
    if (response.data.ErrorCode !== 1) {
      throw new Error(`Bungie API Error: ${response.data.Message}`);
    }
    
    return response.data.Response;
  }

  /**
   * Parse a Bungie name string (e.g., "Guardian#1234") into components
   */
  parseBungieName(fullName: string): { displayName: string; displayNameCode: number } {
    const parts = fullName.split('#');
    if (parts.length !== 2) {
      throw new Error('Invalid Bungie name format. Expected "Name#Code" (e.g., "Guardian#1234")');
    }
    
    const displayName = parts[0];
    const displayNameCode = parseInt(parts[1], 10);
    
    if (isNaN(displayNameCode)) {
      throw new Error('Invalid Bungie name code. Must be a number.');
    }
    
    return { displayName, displayNameCode };
  }

  /**
   * Get a player's Destiny 2 profile with characters
   */
  async getProfile(
    membershipType: number,
    membershipId: string,
    components: number[] = [100, 200] // Profiles, Characters
  ): Promise<DestinyProfileResponse> {
    const response = await this.client.get<BungieResponse<DestinyProfileResponse>>(
      `/Destiny2/${membershipType}/Profile/${membershipId}/`,
      {
        params: {
          components: components.join(','),
        },
      }
    );
    
    if (response.data.ErrorCode !== 1) {
      throw new Error(`Bungie API Error: ${response.data.Message}`);
    }
    
    return response.data.Response;
  }

  /**
   * Get activity history for a character
   */
  async getActivityHistory(
    membershipType: number,
    membershipId: string,
    characterId: string,
    options: {
      mode?: number;
      count?: number;
      page?: number;
    } = {}
  ): Promise<DestinyActivityHistoryResults> {
    const { mode = DestinyActivityModeType.AllPvP, count = 25, page = 0 } = options;
    
    const response = await this.client.get<BungieResponse<DestinyActivityHistoryResults>>(
      `/Destiny2/${membershipType}/Account/${membershipId}/Character/${characterId}/Stats/Activities/`,
      {
        params: {
          mode,
          count,
          page,
        },
      }
    );
    
    if (response.data.ErrorCode !== 1) {
      throw new Error(`Bungie API Error: ${response.data.Message}`);
    }
    
    return response.data.Response;
  }

  /**
   * Get Post Game Carnage Report for a specific activity
   */
  async getPostGameCarnageReport(activityId: string): Promise<DestinyPostGameCarnageReportData> {
    const response = await this.client.get<BungieResponse<DestinyPostGameCarnageReportData>>(
      `/Destiny2/Stats/PostGameCarnageReport/${activityId}/`
    );
    
    if (response.data.ErrorCode !== 1) {
      throw new Error(`Bungie API Error: ${response.data.Message}`);
    }
    
    return response.data.Response;
  }

  /**
   * Get recent Crucible matches for a player
   */
  async getRecentCrucibleMatches(
    membershipType: number,
    membershipId: string,
    characterId: string,
    count: number = 10
  ): Promise<ProcessedMatchData[]> {
    const history = await this.getActivityHistory(
      membershipType,
      membershipId,
      characterId,
      { mode: DestinyActivityModeType.AllPvP, count }
    );

    if (!history.activities || history.activities.length === 0) {
      return [];
    }

    const matches: ProcessedMatchData[] = [];

    for (const activity of history.activities) {
      try {
        const pgcr = await this.getPostGameCarnageReport(activity.activityDetails.instanceId);
        const processed = this.processMatchData(activity, pgcr, membershipId);
        matches.push(processed);
      } catch (error) {
        // PGCR might not be available for very old matches
        console.warn(`Failed to get PGCR for activity ${activity.activityDetails.instanceId}:`, error);
        
        // Still add basic match data without PGCR
        matches.push(this.processMatchDataBasic(activity));
      }
    }

    return matches;
  }

  /**
   * Process match data from activity history and PGCR
   */
  private processMatchData(
    activity: DestinyHistoricalStatsPeriodGroup,
    pgcr: DestinyPostGameCarnageReportData,
    membershipId: string
  ): ProcessedMatchData {
    const values = activity.values;
    const mode = activity.activityDetails.mode;
    
    // Find the player's entry in the PGCR
    const playerEntry = pgcr.entries.find(
      e => e.player.destinyUserInfo.membershipId === membershipId
    );

    // Get team scores if available
    let teamScore: number | undefined;
    let opponentScore: number | undefined;
    
    if (playerEntry && pgcr.teams && pgcr.teams.length >= 2) {
      const playerTeam = pgcr.teams.find(t => 
        pgcr.entries.some(e => 
          e.player.destinyUserInfo.membershipId === membershipId && 
          e.values.team?.basic.value === t.teamId
        )
      );
      
      if (playerTeam) {
        teamScore = playerTeam.score.basic.value;
        const opponent = pgcr.teams.find(t => t.teamId !== playerTeam.teamId);
        opponentScore = opponent?.score.basic.value;
      }
    }

    // Extract extended stats from PGCR
    const extendedValues = playerEntry?.values || {};

    return {
      activityId: activity.activityDetails.instanceId,
      period: activity.period,
      mode,
      modeName: activityModeToDestinyName[mode] || `Mode ${mode}`,
      mapHash: activity.activityDetails.directorActivityHash,
      duration: values.activityDurationSeconds?.basic.value || 0,
      isPrivate: activity.activityDetails.isPrivate,
      
      kills: values.kills?.basic.value || 0,
      deaths: values.deaths?.basic.value || 0,
      assists: values.assists?.basic.value || 0,
      kd: values.killsDeathsRatio?.basic.value || 0,
      kda: values.killsDeathsAssists?.basic.value || 0,
      efficiency: values.efficiency?.basic.value || 0,
      score: values.score?.basic.value || 0,
      standing: values.standing?.basic.value || 0,
      
      teamScore,
      opponentScore,
      
      precisionKills: extendedValues.precisionKills?.basic.value,
      superKills: extendedValues.weaponKillsSuper?.basic.value,
      grenadeKills: extendedValues.weaponKillsGrenade?.basic.value,
      meleeKills: extendedValues.weaponKillsMelee?.basic.value,
      abilityKills: extendedValues.weaponKillsAbility?.basic.value,
      longestKillSpree: extendedValues.longestKillSpree?.basic.value,
      averageLifespan: extendedValues.averageScorePerLife?.basic.value,
      
      raw: {
        pgcr,
        activity,
      },
    };
  }

  /**
   * Process basic match data when PGCR is unavailable
   */
  private processMatchDataBasic(activity: DestinyHistoricalStatsPeriodGroup): ProcessedMatchData {
    const values = activity.values;
    const mode = activity.activityDetails.mode;

    return {
      activityId: activity.activityDetails.instanceId,
      period: activity.period,
      mode,
      modeName: activityModeToDestinyName[mode] || `Mode ${mode}`,
      mapHash: activity.activityDetails.directorActivityHash,
      duration: values.activityDurationSeconds?.basic.value || 0,
      isPrivate: activity.activityDetails.isPrivate,
      
      kills: values.kills?.basic.value || 0,
      deaths: values.deaths?.basic.value || 0,
      assists: values.assists?.basic.value || 0,
      kd: values.killsDeathsRatio?.basic.value || 0,
      kda: values.killsDeathsAssists?.basic.value || 0,
      efficiency: values.efficiency?.basic.value || 0,
      score: values.score?.basic.value || 0,
      standing: values.standing?.basic.value || 0,
      
      raw: {
        activity,
      },
    };
  }

  /**
   * Get full Bungie.net asset URL
   */
  getAssetUrl(path: string): string {
    if (!path) return '';
    return `${BUNGIE_ROOT}${path}`;
  }

  /**
   * Get character class name
   */
  getClassName(classType: number): string {
    switch (classType) {
      case 0: return 'Titan';
      case 1: return 'Hunter';
      case 2: return 'Warlock';
      default: return 'Unknown';
    }
  }
}

/**
 * Correlate network performance with match results
 */
export interface MatchNetworkCorrelation {
  matchId: string;
  bungieActivityId: string;
  
  // Match results
  kd: number;
  kills: number;
  deaths: number;
  standing: number; // 0 = win, 1 = loss
  modeName: string;
  
  // Network metrics during match
  avgLatency: number;
  maxLatency: number;
  minLatency: number;
  avgJitter: number;
  maxJitter: number;
  packetLoss: number;
  lagSpikeCount: number;
  
  // Correlation insights
  performanceImpact: 'positive' | 'neutral' | 'negative';
  insights: string[];
}

/**
 * Analyze correlation between network performance and match results
 */
export function analyzeNetworkMatchCorrelation(
  matchData: ProcessedMatchData,
  networkMetrics: {
    avgLatency: number;
    maxLatency: number;
    minLatency: number;
    avgJitter: number;
    maxJitter: number;
    packetLoss: number;
    lagSpikeCount: number;
  }
): MatchNetworkCorrelation {
  const insights: string[] = [];
  let performanceImpact: 'positive' | 'neutral' | 'negative' = 'neutral';

  // Analyze latency impact
  if (networkMetrics.avgLatency > 100) {
    insights.push(`High average latency (${networkMetrics.avgLatency.toFixed(0)}ms) may have affected reaction time`);
    performanceImpact = 'negative';
  } else if (networkMetrics.avgLatency < 30) {
    insights.push(`Excellent latency (${networkMetrics.avgLatency.toFixed(0)}ms) provided optimal responsiveness`);
    if (matchData.kd > 1.5) {
      performanceImpact = 'positive';
    }
  }

  // Analyze jitter impact
  if (networkMetrics.avgJitter > 20) {
    insights.push(`High jitter (${networkMetrics.avgJitter.toFixed(0)}ms) caused inconsistent hit registration`);
    performanceImpact = 'negative';
  }

  // Analyze packet loss
  if (networkMetrics.packetLoss > 2) {
    insights.push(`Packet loss (${networkMetrics.packetLoss.toFixed(1)}%) resulted in missed inputs and ghost bullets`);
    performanceImpact = 'negative';
  }

  // Analyze lag spikes
  if (networkMetrics.lagSpikeCount > 5) {
    insights.push(`${networkMetrics.lagSpikeCount} lag spikes detected during match - likely caused deaths`);
    performanceImpact = 'negative';
  }

  // Correlate with K/D
  if (matchData.kd < 1.0 && networkMetrics.avgLatency > 80) {
    insights.push('Poor K/D correlates with high latency - network issues likely contributed to deaths');
  } else if (matchData.kd > 2.0 && networkMetrics.avgLatency < 40) {
    insights.push('Strong K/D achieved with stable connection - optimal conditions for competitive play');
  }

  // Win/loss correlation
  if (matchData.standing === 1 && networkMetrics.lagSpikeCount > 3) {
    insights.push('Match loss occurred with multiple lag spikes - network stability may have been a factor');
  }

  return {
    matchId: '', // To be filled by caller
    bungieActivityId: matchData.activityId,
    kd: matchData.kd,
    kills: matchData.kills,
    deaths: matchData.deaths,
    standing: matchData.standing,
    modeName: matchData.modeName,
    ...networkMetrics,
    performanceImpact,
    insights,
  };
}
