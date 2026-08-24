import { Hono } from 'hono';
import type { AppEnv } from '../types.js';
import { prisma } from '../db/client.js';
import { env } from '../config/env.js';
import { optionalAuthMiddleware } from '../middleware/optional-auth.js';
import { ok, fail } from '../lib/response.js';
import { toMessageDto } from '../lib/message-dto.js';
import { parse, publicMessagesQuerySchema } from '../lib/validation.js';

export const stars = new Hono<AppEnv>();

function isValidStarId(starId: string): boolean {
  const n = parseInt(starId.slice(5), 10);
  return Number.isInteger(n) && n >= 0 && n < env.STAR_COUNT;
}

stars.get('/:starId/messages', optionalAuthMiddleware, async (c) => {
  const starId = c.req.param('starId');
  const viewerId = c.get('viewerId');
  if (!isValidStarId(starId)) return c.json(fail('VALIDATION_ERROR', '无效的星星编号'), 400);

  const q = parse(publicMessagesQuerySchema, c.req.query());
  if (!q.success) return c.json(fail('VALIDATION_ERROR', q.error), 400);

  const where = { starId, isPublic: true };
  const [total, items] = await Promise.all([
    prisma.message.count({ where }),
    prisma.message.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: q.data.offset,
      take: q.data.limit,
      include: { reactions: true },
    }),
  ]);

  return c.json(ok({
    messages: items.map((m) => toMessageDto(m, viewerId)),
    total,
    limit: q.data.limit,
    offset: q.data.offset,
  }));
});
