import { describe, expect, it } from 'vitest';
import { signAccessToken, verifyAccessToken, generateRefreshToken, hashRefreshToken } from '../src/lib/token.js';

describe('token', () => {
  it('访问令牌可签名并校验', async () => {
    const token = await signAccessToken('user-1', 'alice');
    const payload = await verifyAccessToken(token);
    expect(payload).not.toBeNull();
    expect(payload!.sub).toBe('user-1');
    expect(payload!.username).toBe('alice');
  });

  it('refresh token 哈希唯一且不可逆', () => {
    const t1 = generateRefreshToken();
    const t2 = generateRefreshToken();
    expect(t1).not.toBe(t2);
    expect(hashRefreshToken(t1)).not.toBe(t1);
    expect(hashRefreshToken(t1)).toBe(hashRefreshToken(t1));
  });
});
