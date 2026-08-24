import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

describe('health', () => {
  it('GET /health 返回 200 与统一格式', async () => {
    const app = createApp();
    const res = await app.request('/health');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { data: { status: string } };
    expect(body.data.status).toBe('ok');
  });
});
