import { HTTPException } from 'hono/http-exception';
import type { ErrorHandler } from 'hono';

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof HTTPException) {
    return c.json({ error: { code: 'HTTP_' + err.status, message: err.message } }, err.status);
  }
  console.error('未处理错误:', err);
  return c.json({ error: { code: 'INTERNAL_SERVER_ERROR', message: '服务器内部错误' } }, 500);
};
