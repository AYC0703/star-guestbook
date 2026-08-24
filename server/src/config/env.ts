import 'dotenv/config';
import { z } from 'zod';

const DEV_JWT_SECRET = 'dev-insecure-secret-do-not-use-in-production-123456';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://star:star@localhost:5432/star_guestbook?schema=public'),
  JWT_SECRET: z.string().min(32).default(DEV_JWT_SECRET),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  STAR_COUNT: z.coerce.number().int().positive().default(5044),
  CORS_ORIGIN: z.string().default('*'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('环境变量校验失败:', parsed.error.flatten().fieldErrors);
  throw new Error('环境变量校验失败');
}

export const env = parsed.data;

if (env.NODE_ENV === 'production' && env.JWT_SECRET === DEV_JWT_SECRET) {
  throw new Error('生产环境必须通过环境变量设置 JWT_SECRET');
}
