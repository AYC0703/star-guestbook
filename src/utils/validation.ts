import { CONFIG } from '../config';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  author: string;
  content: string;
}

// 移除控制字符与 Unicode 双向控制符，防止文本注入/欺骗
export function sanitizeText(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')
    .replace(/[\u202A-\u202E\u2066-\u2069\u200E\u200F\u061C]/g, '');
}

export function validateMessage(author: string, content: string): ValidationResult {
  const errors: string[] = [];
  const a = sanitizeText(author ?? '').trim();
  const c = sanitizeText(content ?? '').trim();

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
