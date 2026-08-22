import { CONFIG } from '../config';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  author: string;
  content: string;
}

export function validateMessage(author: string, content: string): ValidationResult {
  const errors: string[] = [];
  const a = (author ?? '').trim();
  const c = (content ?? '').trim();

  const contentLen = Array.from(c).length;
  if (contentLen === 0) {
    errors.push('留言内容不能为空');
  } else if (contentLen > CONFIG.maxContentLength) {
    errors.push('留言内容不能超过 ' + CONFIG.maxContentLength + ' 字');
  }

  const authorLen = Array.from(a).length;
  if (authorLen > CONFIG.maxAuthorLength) {
    errors.push('作者名不能超过 ' + CONFIG.maxAuthorLength + ' 字');
  }

  return { ok: errors.length === 0, errors, author: a || '匿名', content: c };
}
