import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../types.js';
import { verifyAccessToken } from '../lib/token.js';

export const authMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  const header = c.req.header('Authorization');
  if (!header || !header.startsWith('Bearer ')) {
    return c.json({ error: { code: 'UNAUTHORIZED', message: '未登录' } }, 401);
  }
  const token = header.slice(7);
  const payload = await verifyAccessToken(token);
  if (!payload) {
    return c.json({ error: { code: 'UNAUTHORIZED', message: '登录已过期，请重新登录' } }, 401);
  }
  c.set('userId', payload.sub);
  c.set('username', payload.username);
  await next();
};
