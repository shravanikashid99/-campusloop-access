import { describe, expect, it } from "vitest";
import { InMemoryRateLimiter } from "@/lib/rateLimit";

describe("lib/rateLimit.ts", () => {
  it("allows requests up to the limit and blocks excess until window resets", () => {
    const limiter = new InMemoryRateLimiter(3, 10_000);
    const t0 = 1_000_000;

    expect(limiter.check("1.2.3.4", t0)).toMatchObject({
      allowed: true,
      remaining: 2,
    });
    expect(limiter.check("1.2.3.4", t0 + 1000)).toMatchObject({
      allowed: true,
      remaining: 1,
    });
    expect(limiter.check("1.2.3.4", t0 + 2000)).toMatchObject({
      allowed: true,
      remaining: 0,
    });

    const blocked = limiter.check("1.2.3.4", t0 + 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBe(7);

    // Different IP is unaffected
    expect(limiter.check("5.6.7.8", t0 + 3000).allowed).toBe(true);

    // Window resets after 10 seconds
    expect(limiter.check("1.2.3.4", t0 + 10_000)).toMatchObject({
      allowed: true,
      remaining: 2,
    });
  });

  it("caps stored buckets when maxBuckets is reached", () => {
    const limiter = new InMemoryRateLimiter(2, 60_000, 2);
    expect(limiter.check("ip-1", 1000).allowed).toBe(true);
    expect(limiter.check("ip-2", 1000).allowed).toBe(true);
    expect(limiter.check("ip-3", 1000).allowed).toBe(true);
  });
});
