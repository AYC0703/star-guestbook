import { Hono } from 'hono';
import { Prisma } from '@prisma/client';
import type { AppEnv } from '../types.js';
import { prisma } from '../db/client.js';
import { optionalAuthMiddleware } from '../middleware/optional-auth.js';
import { ok, fail } from '../lib/response.js';
import { toMessageDto } from '../lib/message-dto.js';
import { parse, searchQuerySchema } from '../lib/validation.js';

export const search = new Hono<AppEnv>();

search.get('/', optionalAuthMiddleware, async (c) => {
  const viewerId = c.get('viewerId');
  const q = parse(searchQuerySchema, c.req.query());
  if (!q.success) return c.json(fail('VALIDATION_ERROR', q.error), 400);

  const keyword = q.data.q.trim();
  const where: Prisma.MessageWhereInput = {
    isPublic: true,
    OR: [
      { content: { contains: keyword, mode: 'insensitive' } },
      { author: { contains: keyword, mode: 'insensitive' } },
    ],
  };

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

  return c.json(ok({ messages: items.map((m) => toMessageDto(m, viewerId)), total, limit: q.data.limit, offset: q.data.offset }));
});
