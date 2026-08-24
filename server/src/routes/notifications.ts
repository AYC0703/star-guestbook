import { Hono } from 'hono';
import type { AppEnv } from '../types.js';
import type { Notification, User } from '@prisma/client';
import { prisma } from '../db/client.js';
import { authMiddleware } from '../middleware/auth.js';
import { ok, fail } from '../lib/response.js';
import { parse, notificationsQuerySchema } from '../lib/validation.js';

export const notifications = new Hono<AppEnv>();
notifications.use('*', authMiddleware);

function toNotificationDto(n: Notification & { actor: User }) {
  return {
    id: n.id,
    type: n.type,
    messageId: n.messageId,
    read: n.read,
    createdAt: n.createdAt.toISOString(),
    actorUsername: n.actor.username,
  };
}

notifications.get('/', async (c) => {
  const userId = c.get('userId');
  const q = parse(notificationsQuerySchema, c.req.query());
  if (!q.success) return c.json(fail('VALIDATION_ERROR', q.error), 400);

  const [total, items] = await Promise.all([
    prisma.notification.count({ where: { userId } }),
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip: q.data.offset,
      take: q.data.limit,
      include: { actor: true },
    }),
  ]);

  return c.json(ok({ notifications: items.map(toNotificationDto), total, limit: q.data.limit, offset: q.data.offset }));
});

notifications.get('/unread-count', async (c) => {
  const userId = c.get('userId');
  const count = await prisma.notification.count({ where: { userId, read: false } });
  return c.json(ok({ count }));
});

notifications.post('/read-all', async (c) => {
  const userId = c.get('userId');
  await prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
  return c.json(ok({ read: true }));
});
