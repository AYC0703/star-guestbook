import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { cors } from 'hono/cors';
import type { AppEnv } from './types.js';
import { env } from './config/env.js';
import { errorHandler } from './middleware/error-handler.js';
import { rateLimit } from './middleware/rate-limit.js';
import { health } from './routes/health.js';
import { auth } from './routes/auth.js';
import { messages } from './routes/messages.js';
import { stars } from './routes/stars.js';
import { notifications } from './routes/notifications.js';
import { search } from './routes/search.js';

export function createApp(): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  app.use('*', logger());
  app.use('*', cors({ origin: env.CORS_ORIGIN, allowHeaders: ['Content-Type', 'Authorization'], allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'] }));
  app.onError(errorHandler);

  app.use('/auth/register', rateLimit({ windowMs: 60000, max: 10 }));
  app.use('/auth/login', rateLimit({ windowMs: 60000, max: 20 }));

  app.route('/health', health);
  app.route('/auth', auth);
  app.route('/messages', messages);
  app.route('/stars', stars);
  app.route('/notifications', notifications);
  app.route('/search', search);
  return app;
}
