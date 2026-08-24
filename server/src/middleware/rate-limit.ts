import type { MiddlewareHandler } from 'hono';

interface Bucket {
  count: number;
  resetAt: number;
}

export function rateLimit(options: { windowMs: number; max: number }): MiddlewareHandler {
  const buckets = new Map<string, Bucket>();

  return async (c, next) => {
    const now = Date.now();
    const key = c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || 'local';

    const bucket = buckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      await next();
      return;
    }

    bucket.count += 1;
    if (bucket.count > options.max) {
      return c.json({ error: { code: 'RATE_LIMITED', message: '请求过于频繁，请稍后再试' } }, 429);
    }
    await next();
  };
}
