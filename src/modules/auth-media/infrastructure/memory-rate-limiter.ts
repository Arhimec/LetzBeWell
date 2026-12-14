import type { RateLimiter, RateLimitResult, RateLimitScope } from '../domain/repositories';

export interface RateLimitRule {
  maxRequests: number;
  windowMs: number;
}

export const DEFAULT_RATE_LIMIT_RULES: Record<RateLimitScope, RateLimitRule> = {
  login: { maxRequests: 10, windowMs: 15 * 60 * 1000 },
  rsvp: { maxRequests: 15, windowMs: 15 * 60 * 1000 },
  inquiry: { maxRequests: 10, windowMs: 15 * 60 * 1000 },
  contact: { maxRequests: 10, windowMs: 15 * 60 * 1000 },
  upload: { maxRequests: 30, windowMs: 15 * 60 * 1000 },
  chat: { maxRequests: 25, windowMs: 10 * 60 * 1000 },
};

interface WindowEntry {
  count: number;
  resetAtMs: number;
}

export class MemoryRateLimiter implements RateLimiter {
  private readonly entries = new Map<string, WindowEntry>();
  private readonly rules: Record<RateLimitScope, RateLimitRule>;

  constructor(rules: Partial<Record<RateLimitScope, RateLimitRule>> = {}) {
    this.rules = { ...DEFAULT_RATE_LIMIT_RULES, ...rules };
  }

  consume(scope: RateLimitScope, clientIp: string, nowMs: number = Date.now()): RateLimitResult {
    this.pruneExpired(nowMs);

    const rule = this.rules[scope];
    const key = `${scope}:${clientIp}`;
    const existing = this.entries.get(key);

    if (!existing || existing.resetAtMs <= nowMs) {
      this.entries.set(key, {
        count: 1,
        resetAtMs: nowMs + rule.windowMs,
      });
      return {
        allowed: true,
        retryAfterSeconds: 0,
        remaining: Math.max(0, rule.maxRequests - 1),
      };
    }

    if (existing.count >= rule.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAtMs - nowMs) / 1000));
      return {
        allowed: false,
        retryAfterSeconds,
        remaining: 0,
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      retryAfterSeconds: 0,
      remaining: Math.max(0, rule.maxRequests - existing.count),
    };
  }

  reset(): void {
    this.entries.clear();
  }

  private pruneExpired(nowMs: number): void {
    if (this.entries.size < 500) return;
    for (const [key, entry] of this.entries.entries()) {
      if (entry.resetAtMs <= nowMs) {
        this.entries.delete(key);
      }
    }
  }
}
