import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { errorHandler } from './middleware/error-handler.js';
import { health } from './routes/health.js';

export function createApp(): Hono {
  const app = new Hono();
  app.use('*', logger());
  app.onError(errorHandler);
  app.route('/health', health);
  return app;
}
