import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log('服务已启动: http://localhost:' + info.port);
});
