import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../types.js';
import { verifyAccessToken } from '../lib/token.js';

export const optionalAuthMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  const header = c.req.header('Authorization');
  let viewerId: string | null = null;
  if (header && header.startsWith('Bearer ')) {
    const payload = await verifyAccessToken(header.slice(7));
    if (payload) viewerId = payload.sub;
  }
  c.set('viewerId', viewerId);
  await next();
};
