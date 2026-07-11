import { Ratelimit } from '@upstash/ratelimit';
import { getRedis } from '@/lib/redis';

// Lazy — only instantiated on first call so the module loads cleanly
// even when Redis is not configured (e.g. demo / local dev without Upstash).
let ratelimit: Ratelimit | null = null;
function getRatelimit(): Ratelimit {
  if (!ratelimit) {
    ratelimit = new Ratelimit({
      redis: getRedis(),
      limiter: Ratelimit.slidingWindow(10, '1 m'),
      prefix: '@aidea/ai-generation',
    });
  }
  return ratelimit;
}

export class RateLimitError extends Error {
  readonly code = 'RATE_LIMITED';
  constructor(remaining: number, reset: number) {
    super(`Rate limit exceeded. ${remaining} calls remaining. Resets at ${new Date(reset).toISOString()}`);
    this.name = 'RateLimitError';
  }
}

export async function checkAiRateLimit(identifier: string): Promise<void> {
  try {
    const { success, remaining, reset } = await getRatelimit().limit(identifier);
    if (!success) {
      throw new RateLimitError(remaining, reset);
    }
  } catch (err) {
    // Re-throw real rate limit errors; swallow config errors so that
    // local dev / demo mode works without a live Redis instance.
    if (err instanceof RateLimitError) throw err;
    console.warn('[RateLimit] Skipping AI rate limit check — Redis not available:', (err as Error).message);
  }
}
