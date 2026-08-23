import { CONFIG } from '../config';
import { sanitizeText } from '../utils/validation';
import type { Message } from '../types';

export function exportMessages(messages: Message[]): void {
  const payload = { app: 'star-guestbook', version: 1, exportedAt: new Date().toISOString(), messages };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'star-messages-' + Date.now() + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseImport(text: string): Message[] {
  const data = JSON.parse(text) as unknown;
  const arr = Array.isArray(data)
    ? data
    : (data && typeof data === 'object' && Array.isArray((data as { messages?: unknown }).messages)
      ? (data as { messages: unknown[] }).messages
      : null);
  if (!arr) throw new Error('文件格式不正确');
  return arr
    .map((m, i) => normalizeMessage(m, i))
    .filter((m): m is Message => m !== null);
}

function normalizeMessage(m: unknown, i: number): Message | null {
  if (!m || typeof m !== 'object') return null;
  const o = m as Record<string, unknown>;
  const content = sanitizeText(typeof o.content === 'string' ? o.content : '').trim().slice(0, CONFIG.maxContentLength);
  if (!content) return null;
  const author = sanitizeText(typeof o.author === 'string' ? o.author : '').trim().slice(0, CONFIG.maxAuthorLength);
  const createdAt = typeof o.createdAt === 'number' ? o.createdAt : Date.now();
  const updatedAt = typeof o.updatedAt === 'number' ? o.updatedAt : createdAt;

  let starId: string;
  const rawStar = typeof o.starId === 'string' ? o.starId : '';
  const mStar = /^star-(\d+)$/.exec(rawStar);
  if (mStar) {
    const n = parseInt(mStar[1], 10) % CONFIG.starCount;
    starId = 'star-' + n;
  } else {
    const n = (typeof o.starIndex === 'number' ? o.starIndex : i) % CONFIG.starCount;
    starId = 'star-' + Math.abs(n);
  }

  const id = typeof o.id === 'string' && o.id ? o.id : 'msg-import-' + Date.now() + '-' + i;
  return { id, starId, author: author || '匿名', content, createdAt, updatedAt };
}
