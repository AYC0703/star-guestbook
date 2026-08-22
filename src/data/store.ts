import { db } from './db';
import type { Message } from '../types';

type Listener = (messages: Message[]) => void;

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'msg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
}

class MessageStore {
  private messages: Message[] = [];
  private listeners = new Set<Listener>();
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    try {
      this.messages = await db.getAll();
    } catch (e) {
      console.warn('[store] 无法从 IndexedDB 读取留言，将以内存模式运行', e);
      this.messages = [];
    }
    this.messages.sort((a, b) => b.createdAt - a.createdAt);
    this.initialized = true;
    this.emit();
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn(this.messages);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    for (const fn of this.listeners) fn(this.messages);
  }

  getAll(): Message[] {
    return [...this.messages];
  }

  getByStar(starId: string): Message[] {
    return this.messages.filter((m) => m.starId === starId);
  }

  getById(id: string): Message | undefined {
    return this.messages.find((m) => m.id === id);
  }

  starIdSet(): Set<string> {
    return new Set(this.messages.map((m) => m.starId));
  }

  async add(input: { starId: string; author: string; content: string }): Promise<Message> {
    const now = Date.now();
    const msg: Message = {
      id: makeId(),
      starId: input.starId,
      author: input.author,
      content: input.content,
      createdAt: now,
      updatedAt: now,
    };
    this.messages.unshift(msg);
    this.emit();
    try { await db.put(msg); } catch (e) { console.warn('[store] 持久化失败', e); }
    return msg;
  }

  async update(id: string, patch: { author: string; content: string }): Promise<Message | null> {
    const msg = this.messages.find((m) => m.id === id);
    if (!msg) return null;
    msg.author = patch.author;
    msg.content = patch.content;
    msg.updatedAt = Date.now();
    this.emit();
    try { await db.put(msg); } catch (e) { console.warn('[store] 持久化失败', e); }
    return msg;
  }

  async remove(id: string): Promise<void> {
    this.messages = this.messages.filter((m) => m.id !== id);
    this.emit();
    try { await db.del(id); } catch (e) { console.warn('[store] 持久化失败', e); }
  }

  async clear(): Promise<void> {
    this.messages = [];
    this.emit();
    try { await db.clear(); } catch (e) { console.warn('[store] 持久化失败', e); }
  }

  async replaceAll(messages: Message[]): Promise<void> {
    this.messages = [...messages].sort((a, b) => b.createdAt - a.createdAt);
    this.emit();
    try {
      await db.clear();
      for (const m of messages) await db.put(m);
    } catch (e) { console.warn('[store] 持久化失败', e); }
  }
}

export const store = new MessageStore();
