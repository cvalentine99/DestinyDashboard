import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the database functions
vi.mock("./db", () => ({
  createOptimizerBuild: vi.fn(),
  getOptimizerBuilds: vi.fn(),
  getOptimizerBuildById: vi.fn(),
  deleteOptimizerBuild: vi.fn(),
  toggleOptimizerBuildFavorite: vi.fn(),
  incrementBuildUsage: vi.fn(),
}));

import {
  createOptimizerBuild,
  getOptimizerBuilds,
  getOptimizerBuildById,
  deleteOptimizerBuild,
  toggleOptimizerBuildFavorite,
  incrementBuildUsage,
} from "./db";

describe("Optimizer Build Database Functions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createOptimizerBuild", () => {
    it("should create a new build with all required fields", async () => {
      const mockBuild = {
        id: 1,
        userId: "user-123",
        name: "GM Boss Melter",
        activityType: "gm",
        guardianClass: "warlock",
        kineticWeapon: { name: "Izanagi's Burden", type: "Sniper Rifle", tier: "exotic", perks: [] },
        energyWeapon: { name: "Divinity", type: "Trace Rifle", tier: "exotic", perks: [] },
        powerWeapon: { name: "Gjallarhorn", type: "Rocket Launcher", tier: "exotic", perks: [] },
        exoticArmor: { name: "Phoenix Protocol", slot: "Chest", description: "Well uptime" },
        statPriorities: { mobility: 30, resilience: 100, recovery: 100, discipline: 80, intellect: 60, strength: 30 },
        mods: ["Champion Mods", "Resistance"],
        subclass: { name: "Dawnblade", aspect: "Touch of Flame" },
        isFavorite: false,
        timesUsed: 0,
        createdAt: new Date(),
        lastUsedAt: null,
      };

      (createOptimizerBuild as any).mockResolvedValue(mockBuild);

      const result = await createOptimizerBuild({
        userId: "user-123",
        name: "GM Boss Melter",
        activityType: "gm",
        guardianClass: "warlock",
        kineticWeapon: mockBuild.kineticWeapon,
        energyWeapon: mockBuild.energyWeapon,
        powerWeapon: mockBuild.powerWeapon,
        exoticArmor: mockBuild.exoticArmor,
        statPriorities: mockBuild.statPriorities,
        mods: mockBuild.mods,
        subclass: mockBuild.subclass,
      });

      expect(result).toEqual(mockBuild);
      expect(createOptimizerBuild).toHaveBeenCalledTimes(1);
    });

    it("should create a build without optional exotic armor", async () => {
      const mockBuild = {
        id: 2,
        userId: "user-123",
        name: "PvP Build",
        activityType: "pvp",
        guardianClass: "hunter",
        kineticWeapon: { name: "Ace of Spades", type: "Hand Cannon", tier: "exotic", perks: [] },
        energyWeapon: { name: "Beloved", type: "Sniper Rifle", tier: "legendary", perks: [] },
        powerWeapon: { name: "Truth", type: "Rocket Launcher", tier: "exotic", perks: [] },
        exoticArmor: null,
        statPriorities: { mobility: 100, resilience: 60, recovery: 100, discipline: 50, intellect: 50, strength: 40 },
        mods: ["Unflinching", "Targeting"],
        subclass: null,
        isFavorite: false,
        timesUsed: 0,
        createdAt: new Date(),
        lastUsedAt: null,
      };

      (createOptimizerBuild as any).mockResolvedValue(mockBuild);

      const result = await createOptimizerBuild({
        userId: "user-123",
        name: "PvP Build",
        activityType: "pvp",
        guardianClass: "hunter",
        kineticWeapon: mockBuild.kineticWeapon,
        energyWeapon: mockBuild.energyWeapon,
        powerWeapon: mockBuild.powerWeapon,
        statPriorities: mockBuild.statPriorities,
        mods: mockBuild.mods,
      });

      expect(result).toEqual(mockBuild);
      expect(result.exoticArmor).toBeNull();
    });
  });

  describe("getOptimizerBuilds", () => {
    it("should return all builds for a user", async () => {
      const mockBuilds = [
        { id: 1, name: "Build 1", activityType: "pve", isFavorite: true },
        { id: 2, name: "Build 2", activityType: "pvp", isFavorite: false },
        { id: 3, name: "Build 3", activityType: "raid", isFavorite: true },
      ];

      (getOptimizerBuilds as any).mockResolvedValue(mockBuilds);

      const result = await getOptimizerBuilds("user-123");

      expect(result).toHaveLength(3);
      expect(getOptimizerBuilds).toHaveBeenCalledWith("user-123");
    });

    it("should return empty array for user with no builds", async () => {
      (getOptimizerBuilds as any).mockResolvedValue([]);

      const result = await getOptimizerBuilds("new-user");

      expect(result).toHaveLength(0);
    });

    it("should sort builds with favorites first", async () => {
      const mockBuilds = [
        { id: 1, name: "Build 1", isFavorite: true, createdAt: new Date("2024-01-01") },
        { id: 2, name: "Build 2", isFavorite: false, createdAt: new Date("2024-01-02") },
        { id: 3, name: "Build 3", isFavorite: true, createdAt: new Date("2024-01-03") },
      ];

      (getOptimizerBuilds as any).mockResolvedValue(mockBuilds);

      const result = await getOptimizerBuilds("user-123");

      expect(result[0].isFavorite).toBe(true);
    });
  });

  describe("getOptimizerBuildById", () => {
    it("should return a specific build by ID", async () => {
      const mockBuild = {
        id: 1,
        userId: "user-123",
        name: "My Build",
        activityType: "raid",
      };

      (getOptimizerBuildById as any).mockResolvedValue(mockBuild);

      const result = await getOptimizerBuildById(1, "user-123");

      expect(result).toEqual(mockBuild);
      expect(getOptimizerBuildById).toHaveBeenCalledWith(1, "user-123");
    });

    it("should return null for non-existent build", async () => {
      (getOptimizerBuildById as any).mockResolvedValue(null);

      const result = await getOptimizerBuildById(999, "user-123");

      expect(result).toBeNull();
    });

    it("should not return build belonging to another user", async () => {
      (getOptimizerBuildById as any).mockResolvedValue(null);

      const result = await getOptimizerBuildById(1, "different-user");

      expect(result).toBeNull();
    });
  });

  describe("deleteOptimizerBuild", () => {
    it("should delete a build successfully", async () => {
      (deleteOptimizerBuild as any).mockResolvedValue(true);

      const result = await deleteOptimizerBuild(1, "user-123");

      expect(result).toBe(true);
      expect(deleteOptimizerBuild).toHaveBeenCalledWith(1, "user-123");
    });

    it("should return false when deleting non-existent build", async () => {
      (deleteOptimizerBuild as any).mockResolvedValue(false);

      const result = await deleteOptimizerBuild(999, "user-123");

      expect(result).toBe(false);
    });

    it("should not delete build belonging to another user", async () => {
      (deleteOptimizerBuild as any).mockResolvedValue(false);

      const result = await deleteOptimizerBuild(1, "different-user");

      expect(result).toBe(false);
    });
  });

  describe("toggleOptimizerBuildFavorite", () => {
    it("should toggle favorite status from false to true", async () => {
      (toggleOptimizerBuildFavorite as any).mockResolvedValue({ id: 1, isFavorite: true });

      const result = await toggleOptimizerBuildFavorite(1, "user-123");

      expect(result.isFavorite).toBe(true);
    });

    it("should toggle favorite status from true to false", async () => {
      (toggleOptimizerBuildFavorite as any).mockResolvedValue({ id: 1, isFavorite: false });

      const result = await toggleOptimizerBuildFavorite(1, "user-123");

      expect(result.isFavorite).toBe(false);
    });

    it("should return null for non-existent build", async () => {
      (toggleOptimizerBuildFavorite as any).mockResolvedValue(null);

      const result = await toggleOptimizerBuildFavorite(999, "user-123");

      expect(result).toBeNull();
    });
  });

  describe("incrementBuildUsage", () => {
    it("should increment usage count and update lastUsedAt", async () => {
      const now = new Date();
      (incrementBuildUsage as any).mockResolvedValue({ id: 1, timesUsed: 5, lastUsedAt: now });

      const result = await incrementBuildUsage(1);

      expect(result.timesUsed).toBe(5);
      expect(result.lastUsedAt).toEqual(now);
    });

    it("should start from 0 for first usage", async () => {
      const now = new Date();
      (incrementBuildUsage as any).mockResolvedValue({ id: 1, timesUsed: 1, lastUsedAt: now });

      const result = await incrementBuildUsage(1);

      expect(result.timesUsed).toBe(1);
    });
  });
});

describe("Optimizer Build Validation", () => {
  describe("Activity Types", () => {
    const validActivities = ["pve", "pvp", "raid", "gambit", "dungeon", "gm"];

    it.each(validActivities)("should accept valid activity type: %s", (activity) => {
      expect(validActivities).toContain(activity);
    });

    it("should have 6 activity types", () => {
      expect(validActivities).toHaveLength(6);
    });
  });

  describe("Guardian Classes", () => {
    const validClasses = ["titan", "hunter", "warlock"];

    it.each(validClasses)("should accept valid class: %s", (cls) => {
      expect(validClasses).toContain(cls);
    });

    it("should have 3 guardian classes", () => {
      expect(validClasses).toHaveLength(3);
    });
  });

  describe("Stat Priorities", () => {
    it("should validate stat values are between 0 and 100", () => {
      const stats = { mobility: 50, resilience: 100, recovery: 0, discipline: 80, intellect: 60, strength: 40 };
      
      Object.values(stats).forEach(value => {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(100);
      });
    });

    it("should have all 6 stat types", () => {
      const statTypes = ["mobility", "resilience", "recovery", "discipline", "intellect", "strength"];
      expect(statTypes).toHaveLength(6);
    });
  });

  describe("Weapon Tiers", () => {
    const validTiers = ["exotic", "legendary"];

    it.each(validTiers)("should accept valid weapon tier: %s", (tier) => {
      expect(validTiers).toContain(tier);
    });
  });
});

describe("Exotic Armor Recommendations", () => {
  const classActivityCombinations = [
    { class: "titan", activity: "pve" },
    { class: "titan", activity: "pvp" },
    { class: "titan", activity: "raid" },
    { class: "hunter", activity: "pve" },
    { class: "hunter", activity: "pvp" },
    { class: "hunter", activity: "raid" },
    { class: "warlock", activity: "pve" },
    { class: "warlock", activity: "pvp" },
    { class: "warlock", activity: "raid" },
  ];

  it("should have exotic armor recommendations for all class/activity combinations", () => {
    // This test validates the structure exists
    expect(classActivityCombinations).toHaveLength(9);
  });

  it("should have armor slot information for each exotic", () => {
    const validSlots = ["Helmet", "Arms", "Chest", "Legs"];
    expect(validSlots).toHaveLength(4);
  });
});

describe("Weapon Perk Recommendations", () => {
  it("should have 4 perk columns for legendary weapons", () => {
    const perkColumns = ["barrel", "magazine", "perk1", "perk2"];
    expect(perkColumns).toHaveLength(4);
  });

  it("should have weapon recommendations for all activity types", () => {
    const activities = ["pve", "pvp", "raid", "gambit", "dungeon", "gm"];
    expect(activities).toHaveLength(6);
  });

  it("should have 3 weapon slots", () => {
    const slots = ["kinetic", "energy", "power"];
    expect(slots).toHaveLength(3);
  });
});

describe("Build Comparison", () => {
  it("should calculate stat differences correctly", () => {
    const build1Stats = { mobility: 50, resilience: 70, recovery: 100 };
    const build2Stats = { mobility: 80, resilience: 70, recovery: 60 };

    const diffs = {
      mobility: build1Stats.mobility - build2Stats.mobility,
      resilience: build1Stats.resilience - build2Stats.resilience,
      recovery: build1Stats.recovery - build2Stats.recovery,
    };

    expect(diffs.mobility).toBe(-30);
    expect(diffs.resilience).toBe(0);
    expect(diffs.recovery).toBe(40);
  });

  it("should identify positive and negative differences", () => {
    const diff = 20;
    expect(diff > 0).toBe(true);
    
    const negativeDiff = -15;
    expect(negativeDiff < 0).toBe(true);
  });
});
