import { Ratelimit } from '@upstash/ratelimit';
import { getUpstashRedis } from './redis';

const RATE_LIMIT_MAX = 15;
const RATE_LIMIT_WINDOW_MS = 60_000;

const globalForLimiter = globalThis as unknown as {
  __upstashRatelimit?: Ratelimit;
  __devRateBuckets?: Map<string, number[]>;
};

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

function getUpstashLimiter(): Ratelimit | null {
  const redis = getUpstashRedis();
  if (!redis) return null;

  if (!globalForLimiter.__upstashRatelimit) {
    globalForLimiter.__upstashRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(RATE_LIMIT_MAX, '1 m'),
      prefix: 'ratelimit:paste',
    });
  }
  return globalForLimiter.__upstashRatelimit;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '127.0.0.1';
}

export async function checkRateLimit(ip: string): Promise<RateLimitResult> {
  const limiter = getUpstashLimiter();
  if (limiter) {
    const res = await limiter.limit(ip);
    return {
      allowed: res.success,
      limit: res.limit,
      remaining: res.remaining,
      reset: res.reset,
    };
  }

  // Dev-only in-memory sliding window fallback
  if (!globalForLimiter.__devRateBuckets) {
    globalForLimiter.__devRateBuckets = new Map();
  }

  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const timestamps = (globalForLimiter.__devRateBuckets.get(ip) ?? []).filter(
    (t) => t > windowStart
  );

  if (timestamps.length >= RATE_LIMIT_MAX) {
    const oldest = timestamps[0] ?? now;
    return {
      allowed: false,
      limit: RATE_LIMIT_MAX,
      remaining: 0,
      reset: oldest + RATE_LIMIT_WINDOW_MS,
    };
  }

  timestamps.push(now);
  globalForLimiter.__devRateBuckets.set(ip, timestamps);

  return {
    allowed: true,
    limit: RATE_LIMIT_MAX,
    remaining: Math.max(0, RATE_LIMIT_MAX - timestamps.length),
    reset: now + RATE_LIMIT_WINDOW_MS,
  };
}
