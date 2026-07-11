import { Ratelimit } from '@upstash/ratelimit';
import { getRedis } from '@/lib/redis';

const ratelimit = new Ratelimit({
  redis: getRedis(),
  limiter: Ratelimit.slidingWindow(10, '1 m'),
  prefix: '@aidea/ai-generation',
});

export class RateLimitError extends Error {
  readonly code = 'RATE_LIMITED';
  constructor(remaining: number, reset: number) {
    super(`Rate limit exceeded. ${remaining} calls remaining. Resets at ${new Date(reset).toISOString()}`);
    this.name = 'RateLimitError';
  }
}

export async function checkAiRateLimit(identifier: string): Promise<void> {
  const { success, remaining, reset } = await ratelimit.limit(identifier);
  if (!success) {
    throw new RateLimitError(remaining, reset);
  }
}
