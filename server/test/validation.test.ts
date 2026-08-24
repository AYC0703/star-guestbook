import { describe, expect, it } from 'vitest';
import { registerSchema, createMessageSchema, updateMessageSchema } from '../src/lib/validation.js';

describe('registerSchema', () => {
  it('接受合法用户名与密码', () => {
    expect(registerSchema.safeParse({ username: 'alice', password: '12345678' }).success).toBe(true);
  });
  it('拒绝过短密码', () => {
    expect(registerSchema.safeParse({ username: 'alice', password: '123' }).success).toBe(false);
  });
  it('拒绝非法用户名', () => {
    expect(registerSchema.safeParse({ username: 'a b', password: '12345678' }).success).toBe(false);
  });
});

describe('createMessageSchema', () => {
  it('接受合法留言', () => {
    expect(createMessageSchema.safeParse({ starId: 'star-3', content: '你好' }).success).toBe(true);
  });
  it('拒绝空内容', () => {
    expect(createMessageSchema.safeParse({ starId: 'star-3', content: '   ' }).success).toBe(false);
  });
  it('拒绝非法 starId', () => {
    expect(createMessageSchema.safeParse({ starId: 'abc', content: '你好' }).success).toBe(false);
  });
});

describe('updateMessageSchema', () => {
  it('拒绝空更新', () => {
    expect(updateMessageSchema.safeParse({}).success).toBe(false);
  });
  it('接受只更新内容', () => {
    expect(updateMessageSchema.safeParse({ content: '新内容' }).success).toBe(true);
  });
});
