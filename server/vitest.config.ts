import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      DATABASE_URL: 'postgresql://star:star@localhost:5432/star_guestbook?schema=public',
    },
  },
});
