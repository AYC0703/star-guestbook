import { Hono } from 'hono';
import type { AppEnv } from '../types.js';
import { prisma } from '../db/client.js';
import { env } from '../config/env.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { signAccessToken, generateRefreshToken, hashRefreshToken } from '../lib/token.js';
import { ok, fail } from '../lib/response.js';
import { parse, registerSchema, loginSchema, refreshSchema } from '../lib/validation.js';
import { authMiddleware } from '../middleware/auth.js';

export const auth = new Hono<AppEnv>();

async function issueTokens(userId: string, username: string): Promise<{ accessToken: string; refreshToken: string }> {
  const accessToken = await signAccessToken(userId, username);
  const refreshToken = generateRefreshToken();
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86400000);
  await prisma.refreshToken.create({
    data: { userId, tokenHash: hashRefreshToken(refreshToken), expiresAt },
  });
  return { accessToken, refreshToken };
}

auth.post('/register', async (c) => {
  const body = await c.req.json().catch(() => null);
  const r = parse(registerSchema, body);
  if (!r.success) return c.json(fail('VALIDATION_ERROR', r.error), 400);
  const { username, password } = r.data;

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) return c.json(fail('USERNAME_TAKEN', '用户名已存在'), 409);

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({ data: { username, passwordHash } });
  const tokens = await issueTokens(user.id, user.username);
  return c.json(ok({ user: { id: user.id, username: user.username }, tokens }), 201);
});

auth.post('/login', async (c) => {
  const body = await c.req.json().catch(() => null);
  const r = parse(loginSchema, body);
  if (!r.success) return c.json(fail('VALIDATION_ERROR', r.error), 400);
  const { username, password } = r.data;

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) return c.json(fail('INVALID_CREDENTIALS', '用户名或密码错误'), 401);

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return c.json(fail('INVALID_CREDENTIALS', '用户名或密码错误'), 401);

  const tokens = await issueTokens(user.id, user.username);
  return c.json(ok({ user: { id: user.id, username: user.username }, tokens }));
});

auth.post('/refresh', async (c) => {
  const body = await c.req.json().catch(() => null);
  const r = parse(refreshSchema, body);
  if (!r.success) return c.json(fail('VALIDATION_ERROR', r.error), 400);

  const tokenHash = hashRefreshToken(r.data.refreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash }, include: { user: true } });
  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    return c.json(fail('INVALID_REFRESH_TOKEN', '登录已失效，请重新登录'), 401);
  }

  await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
  const tokens = await issueTokens(stored.user.id, stored.user.username);
  return c.json(ok(tokens));
});

auth.post('/logout', authMiddleware, async (c) => {
  const body = await c.req.json().catch(() => null);
  const refreshToken = body && typeof body.refreshToken === 'string' ? body.refreshToken : null;
  if (refreshToken) {
    const tokenHash = hashRefreshToken(refreshToken);
    await prisma.refreshToken.updateMany({ where: { tokenHash, revokedAt: null }, data: { revokedAt: new Date() } });
  }
  return c.json(ok({ loggedOut: true }));
});

auth.get('/me', authMiddleware, async (c) => {
  const userId = c.get('userId');
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return c.json(fail('NOT_FOUND', '用户不存在'), 404);
  return c.json(ok({ user: { id: user.id, username: user.username } }));
});
