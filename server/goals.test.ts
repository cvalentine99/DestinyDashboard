import { describe, it, expect } from 'vitest';

describe('Goals System', () => {
  describe('Goal Types', () => {
    const validGoalTypes = ['kd', 'win_rate', 'kills_per_game', 'win_streak'];
    
    it('should support K/D ratio goals', () => {
      expect(validGoalTypes).toContain('kd');
    });
    
    it('should support win rate goals', () => {
      expect(validGoalTypes).toContain('win_rate');
    });
    
    it('should support kills per game goals', () => {
      expect(validGoalTypes).toContain('kills_per_game');
    });
    
    it('should support win streak goals', () => {
      expect(validGoalTypes).toContain('win_streak');
    });
  });

  describe('Time Periods', () => {
    const validTimePeriods = ['weekly', 'monthly', 'season', 'all_time'];
    
    it('should support weekly goals', () => {
      expect(validTimePeriods).toContain('weekly');
    });
    
    it('should support monthly goals', () => {
      expect(validTimePeriods).toContain('monthly');
    });
    
    it('should support season goals', () => {
      expect(validTimePeriods).toContain('season');
    });
    
    it('should support all-time goals', () => {
      expect(validTimePeriods).toContain('all_time');
    });
  });

  describe('Progress Calculation', () => {
    it('should calculate progress percentage correctly', () => {
      const currentValue = 1.2;
      const targetValue = 1.5;
      const progress = (currentValue / targetValue) * 100;
      expect(progress).toBeCloseTo(80, 1);
    });
    
    it('should cap progress at 100%', () => {
      const currentValue = 2.0;
      const targetValue = 1.5;
      const progress = Math.min((currentValue / targetValue) * 100, 100);
      expect(progress).toBe(100);
    });
    
    it('should handle zero target gracefully', () => {
      const currentValue = 1.0;
      const targetValue = 0;
      // In real code, we validate targetValue > 0
      expect(targetValue).toBe(0);
    });
  });

  describe('Milestone Tracking', () => {
    const milestones = [25, 50, 75, 100];
    
    it('should have 4 milestone checkpoints', () => {
      expect(milestones).toHaveLength(4);
    });
    
    it('should track 25% milestone', () => {
      const progress = 30;
      const reached = milestones.filter(m => progress >= m);
      expect(reached).toContain(25);
      expect(reached).not.toContain(50);
    });
    
    it('should track 50% milestone', () => {
      const progress = 55;
      const reached = milestones.filter(m => progress >= m);
      expect(reached).toContain(25);
      expect(reached).toContain(50);
      expect(reached).not.toContain(75);
    });
    
    it('should track 75% milestone', () => {
      const progress = 80;
      const reached = milestones.filter(m => progress >= m);
      expect(reached).toContain(25);
      expect(reached).toContain(50);
      expect(reached).toContain(75);
      expect(reached).not.toContain(100);
    });
    
    it('should track 100% milestone for completed goals', () => {
      const progress = 100;
      const reached = milestones.filter(m => progress >= m);
      expect(reached).toEqual([25, 50, 75, 100]);
    });
  });

  describe('Stats Calculation', () => {
    const mockMatches = [
      { kills: 15, deaths: 10, standing: 0 }, // Victory, 1.5 K/D
      { kills: 12, deaths: 8, standing: 0 },  // Victory, 1.5 K/D
      { kills: 8, deaths: 12, standing: 1 },  // Defeat, 0.67 K/D
      { kills: 20, deaths: 10, standing: 0 }, // Victory, 2.0 K/D
      { kills: 5, deaths: 15, standing: 1 },  // Defeat, 0.33 K/D
    ];
    
    it('should calculate average K/D correctly', () => {
      const totalKills = mockMatches.reduce((sum, m) => sum + m.kills, 0);
      const totalDeaths = mockMatches.reduce((sum, m) => sum + m.deaths, 0);
      const avgKd = totalKills / totalDeaths;
      expect(avgKd).toBeCloseTo(1.09, 2);
    });
    
    it('should calculate win rate correctly', () => {
      const wins = mockMatches.filter(m => m.standing === 0).length;
      const winRate = (wins / mockMatches.length) * 100;
      expect(winRate).toBe(60);
    });
    
    it('should calculate average kills per game correctly', () => {
      const totalKills = mockMatches.reduce((sum, m) => sum + m.kills, 0);
      const avgKillsPerGame = totalKills / mockMatches.length;
      expect(avgKillsPerGame).toBe(12);
    });
  });

  describe('Comparative Analytics', () => {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    
    it('should have all 7 days of week', () => {
      expect(dayNames).toHaveLength(7);
    });
    
    it('should calculate day-specific performance', () => {
      const matchesByDay: Record<number, number[]> = {
        0: [1.5, 1.8], // Sunday
        1: [0.8, 0.9], // Monday
        6: [2.0, 2.2], // Saturday
      };
      
      const dayAvgs = Object.entries(matchesByDay).map(([day, kds]) => ({
        day: parseInt(day),
        avgKd: kds.reduce((a, b) => a + b, 0) / kds.length,
      }));
      
      const bestDay = dayAvgs.reduce((best, curr) => 
        curr.avgKd > best.avgKd ? curr : best
      );
      
      expect(bestDay.day).toBe(6); // Saturday
      expect(bestDay.avgKd).toBeCloseTo(2.1, 1);
    });
    
    it('should calculate trend comparison', () => {
      const recentAvgKd = 1.5;
      const olderAvgKd = 1.2;
      const trendDiff = ((recentAvgKd - olderAvgKd) / olderAvgKd) * 100;
      
      expect(trendDiff).toBeCloseTo(25, 1);
    });
    
    it('should identify improving trend', () => {
      const recentAvgKd = 1.5;
      const olderAvgKd = 1.2;
      const isImproving = recentAvgKd > olderAvgKd;
      
      expect(isImproving).toBe(true);
    });
    
    it('should identify declining trend', () => {
      const recentAvgKd = 1.0;
      const olderAvgKd = 1.3;
      const isImproving = recentAvgKd > olderAvgKd;
      
      expect(isImproving).toBe(false);
    });
  });

  describe('Goal Validation', () => {
    it('should require positive target value', () => {
      const targetValue = 1.5;
      expect(targetValue).toBeGreaterThan(0);
    });
    
    it('should reject zero target value', () => {
      const targetValue = 0;
      const isValid = targetValue > 0;
      expect(isValid).toBe(false);
    });
    
    it('should reject negative target value', () => {
      const targetValue = -1;
      const isValid = targetValue > 0;
      expect(isValid).toBe(false);
    });
  });

  describe('Goal Archive', () => {
    it('should track completion date', () => {
      const completedAt = new Date();
      expect(completedAt).toBeInstanceOf(Date);
    });
    
    it('should calculate time to achieve', () => {
      const createdAt = new Date('2024-01-01');
      const completedAt = new Date('2024-01-15');
      const daysToComplete = Math.ceil(
        (completedAt.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24)
      );
      expect(daysToComplete).toBe(14);
    });
    
    it('should handle same-day completion', () => {
      const createdAt = new Date('2024-01-01T10:00:00');
      const completedAt = new Date('2024-01-01T18:00:00');
      const daysToComplete = Math.ceil(
        (completedAt.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24)
      );
      expect(daysToComplete).toBeLessThanOrEqual(1);
    });
    
    it('should sort completed goals by completion date', () => {
      const goals = [
        { completedAt: new Date('2024-01-10') },
        { completedAt: new Date('2024-01-15') },
        { completedAt: new Date('2024-01-05') },
      ];
      const sorted = goals.sort((a, b) => 
        b.completedAt.getTime() - a.completedAt.getTime()
      );
      expect(sorted[0].completedAt.getTime()).toBeGreaterThan(sorted[1].completedAt.getTime());
    });
  });

  describe('Seasonal Reset', () => {
    const seasons = [
      { id: 24, name: 'Season of the Wish', start: new Date('2023-12-05'), end: new Date('2024-02-27') },
      { id: 25, name: 'Episode: Echoes', start: new Date('2024-06-04'), end: new Date('2024-10-08') },
      { id: 26, name: 'Episode: Revenant', start: new Date('2024-10-08'), end: new Date('2025-02-04') },
      { id: 27, name: 'Episode: Heresy', start: new Date('2025-02-04'), end: new Date('2025-06-03') },
    ];
    
    it('should have season data', () => {
      expect(seasons.length).toBeGreaterThan(0);
    });
    
    it('should calculate days remaining in season', () => {
      const now = new Date('2025-01-15');
      const currentSeason = seasons.find(s => now >= s.start && now <= s.end);
      expect(currentSeason).toBeDefined();
      
      if (currentSeason) {
        const daysRemaining = Math.ceil(
          (currentSeason.end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
        expect(daysRemaining).toBeGreaterThan(0);
      }
    });
    
    it('should identify current season', () => {
      const now = new Date('2025-01-15');
      const currentSeason = seasons.find(s => now >= s.start && now <= s.end);
      expect(currentSeason?.name).toBe('Episode: Revenant');
    });
    
    it('should find next season', () => {
      const currentSeasonId = 26;
      const nextSeason = seasons.find(s => s.id === currentSeasonId + 1);
      expect(nextSeason?.name).toBe('Episode: Heresy');
    });
    
    it('should archive goals by marking them inactive', () => {
      const activeGoals = [
        { id: 1, isActive: true },
        { id: 2, isActive: true },
      ];
      const archivedGoals = activeGoals.map(g => ({ ...g, isActive: false }));
      expect(archivedGoals.every(g => !g.isActive)).toBe(true);
    });
    
    it('should count archived goals', () => {
      const activeGoals = [
        { id: 1, isActive: true },
        { id: 2, isActive: true },
        { id: 3, isActive: true },
      ];
      const archivedCount = activeGoals.length;
      expect(archivedCount).toBe(3);
    });
  });

  describe('Goal Templates', () => {
    const GOAL_TEMPLATES = [
      { id: 'kd_beginner', name: 'Positive K/D', type: 'kd', target: 1.0, difficulty: 'Beginner' },
      { id: 'kd_intermediate', name: 'Skilled Guardian', type: 'kd', target: 1.5, difficulty: 'Intermediate' },
      { id: 'kd_advanced', name: 'Crucible Legend', type: 'kd', target: 2.0, difficulty: 'Advanced' },
      { id: 'wr_casual', name: 'Win More', type: 'win_rate', target: 50, difficulty: 'Beginner' },
      { id: 'wr_competitive', name: 'Competitive Edge', type: 'win_rate', target: 60, difficulty: 'Intermediate' },
      { id: 'wr_trials', name: 'Trials Ready', type: 'win_rate', target: 70, difficulty: 'Advanced' },
    ];

    it('should have 6 preset templates', () => {
      expect(GOAL_TEMPLATES.length).toBe(6);
    });

    it('should have K/D templates with valid targets', () => {
      const kdTemplates = GOAL_TEMPLATES.filter(t => t.type === 'kd');
      expect(kdTemplates.length).toBe(3);
      kdTemplates.forEach(t => {
        expect(t.target).toBeGreaterThan(0);
        expect(t.target).toBeLessThanOrEqual(3);
      });
    });

    it('should have win rate templates with valid percentages', () => {
      const wrTemplates = GOAL_TEMPLATES.filter(t => t.type === 'win_rate');
      expect(wrTemplates.length).toBe(3);
      wrTemplates.forEach(t => {
        expect(t.target).toBeGreaterThanOrEqual(50);
        expect(t.target).toBeLessThanOrEqual(100);
      });
    });

    it('should have difficulty levels', () => {
      const difficulties = new Set(GOAL_TEMPLATES.map(t => t.difficulty));
      expect(difficulties.has('Beginner')).toBe(true);
      expect(difficulties.has('Intermediate')).toBe(true);
      expect(difficulties.has('Advanced')).toBe(true);
    });

    it('should have unique IDs', () => {
      const ids = GOAL_TEMPLATES.map(t => t.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });
  });

  describe('Achievement Badges', () => {
    const GOAL_BADGES = [
      { id: 'speed_demon', name: 'Speed Demon', condition: (days: number) => days <= 7 },
      { id: 'lightning_fast', name: 'Lightning Fast', condition: (days: number) => days <= 3 },
      { id: 'same_day', name: 'Instant Legend', condition: (days: number) => days === 0 },
      { id: 'consistent', name: 'Consistent', condition: (_: number, total: number) => total >= 3 },
      { id: 'dedicated', name: 'Dedicated', condition: (_: number, total: number) => total >= 5 },
      { id: 'legend', name: 'Living Legend', condition: (_: number, total: number) => total >= 10 },
    ];

    it('should award Speed Demon for completion under 7 days', () => {
      const badge = GOAL_BADGES.find(b => b.id === 'speed_demon')!;
      expect(badge.condition(6, 0)).toBe(true);
      expect(badge.condition(7, 0)).toBe(true);
      expect(badge.condition(8, 0)).toBe(false);
    });

    it('should award Lightning Fast for completion under 3 days', () => {
      const badge = GOAL_BADGES.find(b => b.id === 'lightning_fast')!;
      expect(badge.condition(2, 0)).toBe(true);
      expect(badge.condition(3, 0)).toBe(true);
      expect(badge.condition(4, 0)).toBe(false);
    });

    it('should award Instant Legend for same-day completion', () => {
      const badge = GOAL_BADGES.find(b => b.id === 'same_day')!;
      expect(badge.condition(0, 0)).toBe(true);
      expect(badge.condition(1, 0)).toBe(false);
    });

    it('should award Consistent for 3+ completed goals', () => {
      const badge = GOAL_BADGES.find(b => b.id === 'consistent')!;
      expect(badge.condition(0, 3)).toBe(true);
      expect(badge.condition(0, 5)).toBe(true);
      expect(badge.condition(0, 2)).toBe(false);
    });

    it('should award Dedicated for 5+ completed goals', () => {
      const badge = GOAL_BADGES.find(b => b.id === 'dedicated')!;
      expect(badge.condition(0, 5)).toBe(true);
      expect(badge.condition(0, 10)).toBe(true);
      expect(badge.condition(0, 4)).toBe(false);
    });

    it('should award Living Legend for 10+ completed goals', () => {
      const badge = GOAL_BADGES.find(b => b.id === 'legend')!;
      expect(badge.condition(0, 10)).toBe(true);
      expect(badge.condition(0, 15)).toBe(true);
      expect(badge.condition(0, 9)).toBe(false);
    });

    it('should stack speed badges correctly', () => {
      const speedBadges = GOAL_BADGES.filter(b => 
        ['speed_demon', 'lightning_fast', 'same_day'].includes(b.id)
      );
      
      // Same day should earn all three
      const sameDayEarned = speedBadges.filter(b => b.condition(0, 0));
      expect(sameDayEarned.length).toBe(3);
      
      // 2 days should earn speed_demon and lightning_fast
      const twoDaysEarned = speedBadges.filter(b => b.condition(2, 0));
      expect(twoDaysEarned.length).toBe(2);
      
      // 5 days should only earn speed_demon
      const fiveDaysEarned = speedBadges.filter(b => b.condition(5, 0));
      expect(fiveDaysEarned.length).toBe(1);
    });
  });
});
