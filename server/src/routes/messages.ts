import { Hono } from 'hono';
import type { AppEnv } from '../types.js';
import type { Reply, User } from '@prisma/client';
import { prisma } from '../db/client.js';
import { env } from '../config/env.js';
import { authMiddleware } from '../middleware/auth.js';
import { ok, fail } from '../lib/response.js';
import { toMessageDto } from '../lib/message-dto.js';
import { parse, createMessageSchema, updateMessageSchema, listMessagesQuerySchema, importMessagesSchema, reactionSchema, replySchema } from '../lib/validation.js';

export const messages = new Hono<AppEnv>();

messages.use('*', authMiddleware);

function isValidStarId(starId: string): boolean {
  const n = parseInt(starId.slice(5), 10);
  return Number.isInteger(n) && n >= 0 && n < env.STAR_COUNT;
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
      include: { reactions: true },
    }),
  ]);

  return c.json(ok({ messages: items.map((m) => toMessageDto(m, userId)), total, limit: q.data.limit, offset: q.data.offset }));
});

messages.post('/', async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json().catch(() => null);
  const r = parse(createMessageSchema, body);
  if (!r.success) return c.json(fail('VALIDATION_ERROR', r.error), 400);
  const { starId, content, author, isPublic } = r.data;

  if (!isValidStarId(starId)) return c.json(fail('VALIDATION_ERROR', '无效的星星编号'), 400);

  const message = await prisma.message.create({
    data: { userId, starId, content, author: author?.trim() || '匿名', isPublic: isPublic ?? false },
    include: { reactions: true },
  });
  return c.json(ok({ message: toMessageDto(message, userId) }), 201);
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
  return c.json(ok({ imported: created.length }), 201);
});

messages.post('/:id/reactions', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const r = parse(reactionSchema, body);
  if (!r.success) return c.json(fail('VALIDATION_ERROR', r.error), 400);

  const existing = await prisma.message.findUnique({ where: { id } });
  if (!existing) return c.json(fail('NOT_FOUND', '留言不存在'), 404);

  const prev = await prisma.reaction.findUnique({ where: { messageId_userId: { messageId: id, userId } } });
  await prisma.reaction.upsert({
    where: { messageId_userId: { messageId: id, userId } },
    create: { messageId: id, userId, emoji: r.data.emoji },
    update: { emoji: r.data.emoji },
  });

  if (!prev && existing.userId !== userId) {
    await prisma.notification.create({
      data: { userId: existing.userId, actorId: userId, type: 'reaction', messageId: id },
    });
  }

  const message = await prisma.message.findUnique({ where: { id }, include: { reactions: true } });
  return c.json(ok({ message: toMessageDto(message!, userId) }));
});

messages.delete('/:id/reactions', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');

  await prisma.reaction.deleteMany({ where: { messageId: id, userId } });
  const message = await prisma.message.findUnique({ where: { id }, include: { reactions: true } });
  if (!message) return c.json(fail('NOT_FOUND', '留言不存在'), 404);
  return c.json(ok({ message: toMessageDto(message, userId) }));
});

function toReplyDto(r: Reply & { user: User }) {
  return {
    id: r.id,
    content: r.content,
    authorUsername: r.user.username,
    createdAt: r.createdAt.toISOString(),
  };
}

messages.get('/:id/replies', async (c) => {
  const id = c.req.param('id');
  const replies = await prisma.reply.findMany({
    where: { messageId: id },
    orderBy: { createdAt: 'asc' },
    include: { user: true },
  });
  return c.json(ok({ replies: replies.map(toReplyDto) }));
});

messages.post('/:id/replies', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const r = parse(replySchema, body);
  if (!r.success) return c.json(fail('VALIDATION_ERROR', r.error), 400);

  const message = await prisma.message.findUnique({ where: { id } });
  if (!message) return c.json(fail('NOT_FOUND', '留言不存在'), 404);

  const reply = await prisma.reply.create({
    data: { messageId: id, userId, content: r.data.content },
    include: { user: true },
  });

  if (message.userId !== userId) {
    await prisma.notification.create({
      data: { userId: message.userId, actorId: userId, type: 'reply', messageId: id },
    });
  }

  return c.json(ok({ reply: toReplyDto(reply) }), 201);
});

messages.delete('/:id/replies/:replyId', async (c) => {
  const userId = c.get('userId');
  const replyId = c.req.param('replyId');
  const reply = await prisma.reply.findUnique({ where: { id: replyId } });
  if (!reply) return c.json(fail('NOT_FOUND', '回复不存在'), 404);
  if (reply.userId !== userId) return c.json(fail('FORBIDDEN', '无权操作该回复'), 403);
  await prisma.reply.delete({ where: { id: replyId } });
  return c.json(ok({ deleted: true }));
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

  const data: { content?: string; author?: string; isPublic?: boolean } = {};
  if (r.data.content !== undefined) data.content = r.data.content;
  if (r.data.author !== undefined) data.author = r.data.author.trim() || '匿名';
  if (r.data.isPublic !== undefined) data.isPublic = r.data.isPublic;

  const updated = await prisma.message.update({ where: { id }, data, include: { reactions: true } });
  return c.json(ok({ message: toMessageDto(updated, userId) }));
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
