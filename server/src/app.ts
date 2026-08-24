import { Hono } from 'hono';
import { logger } from 'hono/logger';
import type { AppEnv } from './types.js';
import { errorHandler } from './middleware/error-handler.js';
import { rateLimit } from './middleware/rate-limit.js';
import { health } from './routes/health.js';
import { auth } from './routes/auth.js';
import { messages } from './routes/messages.js';

export function createApp(): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  app.use('*', logger());
  app.onError(errorHandler);

  app.use('/auth/register', rateLimit({ windowMs: 60000, max: 10 }));
  app.use('/auth/login', rateLimit({ windowMs: 60000, max: 20 }));

  app.route('/health', health);
  app.route('/auth', auth);
  app.route('/messages', messages);
  return app;
}
