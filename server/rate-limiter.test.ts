import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { RateLimiter, enforceRateLimit } from "./rate-limiter";

describe("RateLimiter", () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    vi.useFakeTimers();
    limiter = new RateLimiter({
      maxRequests: 3,
      windowMs: 60000, // 1 minute
      name: "Test Limiter",
    });
  });

  afterEach(() => {
    limiter.destroy();
    vi.useRealTimers();
  });

  describe("check()", () => {
    it("should allow requests under the limit", () => {
      const result = limiter.check(1);
      expect(result.allowed).toBe(true);
      if (result.allowed) {
        expect(result.remaining).toBe(2);
      }
    });

    it("should track remaining requests accurately", () => {
      const r1 = limiter.check(1);
      expect(r1.allowed).toBe(true);
      if (r1.allowed) expect(r1.remaining).toBe(2);

      const r2 = limiter.check(1);
      expect(r2.allowed).toBe(true);
      if (r2.allowed) expect(r2.remaining).toBe(1);

      const r3 = limiter.check(1);
      expect(r3.allowed).toBe(true);
      if (r3.allowed) expect(r3.remaining).toBe(0);
    });

    it("should reject requests over the limit", () => {
      limiter.check(1);
      limiter.check(1);
      limiter.check(1);

      const result = limiter.check(1);
      expect(result.allowed).toBe(false);
      if (!result.allowed) {
        expect(result.remaining).toBe(0);
        expect(result.retryAfterMs).toBeGreaterThan(0);
        expect(result.retryAfterMs).toBeLessThanOrEqual(60000);
      }
    });

    it("should track users independently", () => {
      // User 1 exhausts their limit
      limiter.check(1);
      limiter.check(1);
      limiter.check(1);
      const user1Result = limiter.check(1);
      expect(user1Result.allowed).toBe(false);

      // User 2 should still be allowed
      const user2Result = limiter.check(2);
      expect(user2Result.allowed).toBe(true);
    });

    it("should reset after the window expires", () => {
      limiter.check(1);
      limiter.check(1);
      limiter.check(1);

      // Should be blocked
      const blocked = limiter.check(1);
      expect(blocked.allowed).toBe(false);

      // Advance time past the window
      vi.advanceTimersByTime(61000);

      // Should be allowed again
      const allowed = limiter.check(1);
      expect(allowed.allowed).toBe(true);
      if (allowed.allowed) {
        expect(allowed.remaining).toBe(2);
      }
    });

    it("should use sliding window (partial expiry)", () => {
      // Make 3 requests at t=0
      limiter.check(1);
      limiter.check(1);
      limiter.check(1);

      // At t=30s, still blocked
      vi.advanceTimersByTime(30000);
      const stillBlocked = limiter.check(1);
      expect(stillBlocked.allowed).toBe(false);

      // At t=61s, the first 3 requests have expired
      vi.advanceTimersByTime(31000);
      const nowAllowed = limiter.check(1);
      expect(nowAllowed.allowed).toBe(true);
    });

    it("should provide accurate retryAfterMs", () => {
      limiter.check(1);
      limiter.check(1);
      limiter.check(1);

      // Advance 30 seconds
      vi.advanceTimersByTime(30000);

      const result = limiter.check(1);
      expect(result.allowed).toBe(false);
      if (!result.allowed) {
        // The oldest request was at t=0, so it expires at t=60s.
        // We're at t=30s, so retryAfter should be ~30s
        expect(result.retryAfterMs).toBeGreaterThan(29000);
        expect(result.retryAfterMs).toBeLessThanOrEqual(30000);
      }
    });
  });

  describe("peek()", () => {
    it("should show usage without consuming a request", () => {
      limiter.check(1);
      limiter.check(1);

      const peek = limiter.peek(1);
      expect(peek.used).toBe(2);
      expect(peek.remaining).toBe(1);
      expect(peek.windowMs).toBe(60000);

      // Peek should not consume a request
      const stillAllowed = limiter.check(1);
      expect(stillAllowed.allowed).toBe(true);
    });

    it("should return full capacity for unknown users", () => {
      const peek = limiter.peek(999);
      expect(peek.used).toBe(0);
      expect(peek.remaining).toBe(3);
    });
  });

  describe("getConfig()", () => {
    it("should return the limiter configuration", () => {
      const config = limiter.getConfig();
      expect(config.maxRequests).toBe(3);
      expect(config.windowMs).toBe(60000);
      expect(config.name).toBe("Test Limiter");
    });

    it("should return a copy (not the original reference)", () => {
      const config = limiter.getConfig();
      (config as any).maxRequests = 999;
      expect(limiter.getConfig().maxRequests).toBe(3);
    });
  });

  describe("destroy()", () => {
    it("should clear all data", () => {
      limiter.check(1);
      limiter.check(2);
      limiter.destroy();

      // After destroy, a new check should start fresh
      // (but the limiter is technically destroyed, so we test peek)
      const peek = limiter.peek(1);
      expect(peek.used).toBe(0);
    });
  });
});

describe("enforceRateLimit()", () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    vi.useFakeTimers();
    limiter = new RateLimiter({
      maxRequests: 2,
      windowMs: 60000,
      name: "Ghost Lore Chat",
    });
  });

  afterEach(() => {
    limiter.destroy();
    vi.useRealTimers();
  });

  it("should not throw when under the limit", () => {
    expect(() => enforceRateLimit(limiter, 1)).not.toThrow();
  });

  it("should throw TRPCError when over the limit", () => {
    enforceRateLimit(limiter, 1);
    enforceRateLimit(limiter, 1);

    expect(() => enforceRateLimit(limiter, 1)).toThrow(
      /Rate limit exceeded for Ghost Lore Chat/
    );
  });

  it("should include retry time in error message", () => {
    enforceRateLimit(limiter, 1);
    enforceRateLimit(limiter, 1);

    try {
      enforceRateLimit(limiter, 1);
      expect.unreachable("Should have thrown");
    } catch (error: any) {
      expect(error.message).toContain("Please wait");
      expect(error.message).toContain("seconds");
      expect(error.message).toContain("Guardian");
      expect(error.code).toBe("TOO_MANY_REQUESTS");
    }
  });

  it("should allow requests again after window expires", () => {
    enforceRateLimit(limiter, 1);
    enforceRateLimit(limiter, 1);

    // Should throw
    expect(() => enforceRateLimit(limiter, 1)).toThrow();

    // Advance past window
    vi.advanceTimersByTime(61000);

    // Should not throw
    expect(() => enforceRateLimit(limiter, 1)).not.toThrow();
  });

  it("should not affect different users", () => {
    enforceRateLimit(limiter, 1);
    enforceRateLimit(limiter, 1);

    // User 1 is blocked
    expect(() => enforceRateLimit(limiter, 1)).toThrow();

    // User 2 is fine
    expect(() => enforceRateLimit(limiter, 2)).not.toThrow();
  });
});

describe("Pre-configured limiters", () => {
  it("should export all application limiters", async () => {
    const { llmChatLimiter, llmVoiceLimiter, bungieApiLimiter, extrahopApiLimiter } = await import("./rate-limiter");
    
    expect(llmChatLimiter).toBeDefined();
    expect(llmChatLimiter.getConfig().maxRequests).toBe(10);
    expect(llmChatLimiter.getConfig().windowMs).toBe(60000);
    
    expect(llmVoiceLimiter).toBeDefined();
    expect(llmVoiceLimiter.getConfig().maxRequests).toBe(5);
    
    expect(bungieApiLimiter).toBeDefined();
    expect(bungieApiLimiter.getConfig().maxRequests).toBe(25);
    
    expect(extrahopApiLimiter).toBeDefined();
    expect(extrahopApiLimiter.getConfig().maxRequests).toBe(30);
  });
});
