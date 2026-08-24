import { z } from 'zod';

export const registerSchema = z.object({
  username: z.string().regex(/^[a-zA-Z0-9_]{3,32}$/, '用户名需为 3-32 位字母/数字/下划线'),
  password: z.string().min(8, '密码至少 8 位').max(128),
});

export const loginSchema = z.object({
  username: z.string().min(1).max(64),
  password: z.string().min(1).max(128),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const createMessageSchema = z.object({
  starId: z.string().regex(/^star-\d+$/, 'starId 格式错误'),
  content: z.string().trim().min(1, '留言内容不能为空').max(500, '留言内容不能超过 500 字'),
  author: z.string().trim().max(50).optional(),
  isPublic: z.boolean().optional(),
});

export const updateMessageSchema = z
  .object({
    content: z.string().trim().min(1).max(500).optional(),
    author: z.string().trim().max(50).optional(),
    isPublic: z.boolean().optional(),
  })
  .refine((v) => v.content !== undefined || v.author !== undefined || v.isPublic !== undefined, {
    message: '至少提供一个要更新的字段',
  });

export const importMessagesSchema = z.object({
  messages: z
    .array(
      z.object({
        starId: z.string().regex(/^star-\d+$/, 'starId 格式错误'),
        content: z.string().trim().min(1, '留言内容不能为空').max(500, '留言内容不能超过 500 字'),
        author: z.string().trim().max(50).optional(),
        createdAt: z.string().datetime().optional(),
      }),
    )
    .min(1)
    .max(2000),
});

export const listMessagesQuerySchema = z.object({
  starId: z.string().regex(/^star-\d+$/).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export const ALLOWED_REACTIONS = ['❤️', '👍', '✨', '🌟', '🔥', '💫'] as const;

export const reactionSchema = z.object({
  emoji: z.enum(ALLOWED_REACTIONS),
});

export const publicMessagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export const replySchema = z.object({
  content: z.string().trim().min(1, '回复内容不能为空').max(500, '回复内容不能超过 500 字'),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1, '请输入搜索关键词').max(100),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export const notificationsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export function parse<T>(schema: z.ZodType<T>, data: unknown): { success: true; data: T } | { success: false; error: string } {
  const r = schema.safeParse(data);
  if (r.success) return { success: true, data: r.data };
  const first = r.error.issues[0];
  return { success: false, error: first ? first.message : '参数校验失败' };
}
