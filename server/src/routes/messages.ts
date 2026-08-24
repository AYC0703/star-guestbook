import { Hono } from 'hono';
import type { Message } from '@prisma/client';
import type { AppEnv } from '../types.js';
import { prisma } from '../db/client.js';
import { env } from '../config/env.js';
import { authMiddleware } from '../middleware/auth.js';
import { ok, fail } from '../lib/response.js';
import { parse, createMessageSchema, updateMessageSchema, listMessagesQuerySchema, importMessagesSchema } from '../lib/validation.js';

export const messages = new Hono<AppEnv>();

messages.use('*', authMiddleware);

function isValidStarId(starId: string): boolean {
  const n = parseInt(starId.slice(5), 10);
  return Number.isInteger(n) && n >= 0 && n < env.STAR_COUNT;
}

function toMessageDto(m: Message) {
  return {
    id: m.id,
    starId: m.starId,
    author: m.author,
    content: m.content,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}

messages.get('/', async (c) => {
  const userId = c.get('userId');
  const q = parse(listMessagesQuerySchema, c.req.query());
  if (!q.success) return c.json(fail('VALIDATION_ERROR', q.error), 400);

  const where: { userId: string; starId?: string } = { userId };
  if (q.data.starId) where.starId = q.data.starId;

  const [total, items] = await Promise.all([
    prisma.message.count({ where }),
    prisma.message.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: q.data.offset,
      take: q.data.limit,
    }),
  ]);

  return c.json(ok({ messages: items.map(toMessageDto), total, limit: q.data.limit, offset: q.data.offset }));
});

messages.post('/', async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json().catch(() => null);
  const r = parse(createMessageSchema, body);
  if (!r.success) return c.json(fail('VALIDATION_ERROR', r.error), 400);
  const { starId, content, author } = r.data;

  if (!isValidStarId(starId)) return c.json(fail('VALIDATION_ERROR', '无效的星星编号'), 400);

  const message = await prisma.message.create({
    data: { userId, starId, content, author: author?.trim() || '匿名' },
  });
  return c.json(ok({ message: toMessageDto(message) }), 201);
});

messages.post('/import', async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json().catch(() => null);
  const r = parse(importMessagesSchema, body);
  if (!r.success) return c.json(fail('VALIDATION_ERROR', r.error), 400);

  const items = r.data.messages;
  for (const m of items) {
    if (!isValidStarId(m.starId)) return c.json(fail('VALIDATION_ERROR', '无效的星星编号'), 400);
  }

  const datas = items.map((m) => {
    const data: { userId: string; starId: string; content: string; author: string; createdAt?: Date } = {
      userId,
      starId: m.starId,
      content: m.content,
      author: m.author?.trim() || '匿名',
    };
    if (m.createdAt) data.createdAt = new Date(m.createdAt);
    return data;
  });

  const created = await prisma.$transaction(datas.map((data) => prisma.message.create({ data })));
  return c.json(ok({ imported: created.length, messages: created.map(toMessageDto) }), 201);
});

messages.patch('/:id', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const r = parse(updateMessageSchema, body);
  if (!r.success) return c.json(fail('VALIDATION_ERROR', r.error), 400);

  const existing = await prisma.message.findUnique({ where: { id } });
  if (!existing) return c.json(fail('NOT_FOUND', '留言不存在'), 404);
  if (existing.userId !== userId) return c.json(fail('FORBIDDEN', '无权操作该留言'), 403);

  const data: { content?: string; author?: string } = {};
  if (r.data.content !== undefined) data.content = r.data.content;
  if (r.data.author !== undefined) data.author = r.data.author.trim() || '匿名';

  const updated = await prisma.message.update({ where: { id }, data });
  return c.json(ok({ message: toMessageDto(updated) }));
});

messages.delete('/:id', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');

  const existing = await prisma.message.findUnique({ where: { id } });
  if (!existing) return c.json(fail('NOT_FOUND', '留言不存在'), 404);
  if (existing.userId !== userId) return c.json(fail('FORBIDDEN', '无权操作该留言'), 403);

  await prisma.message.delete({ where: { id } });
  return c.json(ok({ deleted: true }));
});
