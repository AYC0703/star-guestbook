import { Hono } from 'hono';
import { prisma } from '../db/client.js';
import { ok, fail } from '../lib/response.js';

export const health = new Hono();

health.get('/', (c) => {
  return c.json(ok({ status: 'ok', uptime: process.uptime() }), 200);
});

health.get('/db', async (c) => {
  try {
    // 健康检查用常量 SQL，无用户输入，安全
    await prisma.$queryRawUnsafe('SELECT 1');
    return c.json(ok({ database: 'connected' }), 200);
  } catch (err) {
    console.error('数据库连接失败:', err);
    return c.json(fail('DB_UNAVAILABLE', '数据库连接失败'), 503);
  }
});
