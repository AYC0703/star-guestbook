import type { Message } from '../types';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3000';

export const ALLOWED_REACTIONS = ['❤️', '👍', '✨', '🌟', '🔥', '💫'] as const;

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

let accessToken: string | null = null;
let refreshHandler: (() => Promise<boolean>) | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function setRefreshHandler(fn: (() => Promise<boolean>) | null): void {
  refreshHandler = fn;
}

async function request<T>(path: string, options: RequestInit = {}, retried = false): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) headers['Authorization'] = 'Bearer ' + accessToken;

  const res = await fetch(BASE_URL + path, { ...options, headers });
  const body = await res.json().catch(() => null);

  if (res.status === 401 && !retried && refreshHandler) {
    const ok = await refreshHandler();
    if (ok) return request<T>(path, options, true);
  }

  if (!res.ok) {
    const code = body?.error?.code ?? 'HTTP_' + res.status;
    const message = body?.error?.message ?? '请求失败';
    throw new ApiError(res.status, code, message);
  }

  return (body?.data ?? body) as T;
}

export interface ApiUser { id: string; username: string; }
export interface ApiTokens { accessToken: string; refreshToken: string; }
export interface ApiMessageDto {
  id: string;
  starId: string;
  author: string;
  content: string;
  isPublic: boolean;
  reactionCounts: Record<string, number>;
  myReaction: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface AuthResponse { user: ApiUser; tokens: ApiTokens; }

export interface PublicMessage {
  id: string;
  author: string;
  content: string;
  createdAt: number;
  reactionCounts: Record<string, number>;
  myReaction: string | null;
}

export function apiMessageToMessage(m: ApiMessageDto): Message {
  return {
    id: m.id,
    starId: m.starId,
    author: m.author,
    content: m.content,
    isPublic: m.isPublic ?? false,
    createdAt: new Date(m.createdAt).getTime(),
    updatedAt: new Date(m.updatedAt).getTime(),
  };
}

export function apiMessageToPublicMessage(m: ApiMessageDto): PublicMessage {
  return {
    id: m.id,
    author: m.author,
    content: m.content,
    createdAt: new Date(m.createdAt).getTime(),
    reactionCounts: m.reactionCounts ?? {},
    myReaction: m.myReaction ?? null,
  };
}

export interface ApiReplyDto {
  id: string;
  content: string;
  authorUsername: string;
  createdAt: string;
}

export interface ApiNotificationDto {
  id: string;
  type: string;
  messageId: string;
  read: boolean;
  createdAt: string;
  actorUsername: string;
}

export interface Reply {
  id: string;
  content: string;
  authorUsername: string;
  createdAt: number;
}

export function apiReplyToReply(r: ApiReplyDto): Reply {
  return { id: r.id, content: r.content, authorUsername: r.authorUsername, createdAt: new Date(r.createdAt).getTime() };
}

export interface SearchResult {
  id: string;
  starId: string;
  author: string;
  content: string;
  createdAt: number;
  reactionCounts: Record<string, number>;
  myReaction: string | null;
}

export function apiMessageToSearchResult(m: ApiMessageDto): SearchResult {
  return {
    id: m.id,
    starId: m.starId,
    author: m.author,
    content: m.content,
    createdAt: new Date(m.createdAt).getTime(),
    reactionCounts: m.reactionCounts ?? {},
    myReaction: m.myReaction ?? null,
  };
}

export const api = {
  register(username: string, password: string): Promise<AuthResponse> {
    return request('/auth/register', { method: 'POST', body: JSON.stringify({ username, password }) });
  },
  login(username: string, password: string): Promise<AuthResponse> {
    return request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
  },
  refresh(refreshToken: string): Promise<ApiTokens> {
    return request('/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken }) });
  },
  logout(refreshToken: string): Promise<{ loggedOut: boolean }> {
    return request('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) });
  },
  me(): Promise<{ user: ApiUser }> {
    return request('/auth/me');
  },
  getMessages(query: { starId?: string; limit?: number; offset?: number } = {}): Promise<{ messages: ApiMessageDto[]; total: number; limit: number; offset: number }> {
    const params = new URLSearchParams();
    if (query.starId) params.set('starId', query.starId);
    if (query.limit) params.set('limit', String(query.limit));
    if (query.offset) params.set('offset', String(query.offset));
    const qs = params.toString();
    return request('/messages' + (qs ? '?' + qs : ''));
  },
  createMessage(data: { starId: string; content: string; author?: string; isPublic?: boolean }): Promise<{ message: ApiMessageDto }> {
    return request('/messages', { method: 'POST', body: JSON.stringify(data) });
  },
  updateMessage(id: string, data: { content?: string; author?: string; isPublic?: boolean }): Promise<{ message: ApiMessageDto }> {
    return request('/messages/' + id, { method: 'PATCH', body: JSON.stringify(data) });
  },
  deleteMessage(id: string): Promise<{ deleted: boolean }> {
    return request('/messages/' + id, { method: 'DELETE' });
  },
  importMessages(messages: { starId: string; content: string; author: string; createdAt: string }[]): Promise<{ imported: number }> {
    return request('/messages/import', { method: 'POST', body: JSON.stringify({ messages }) });
  },
  getPublicMessages(starId: string, query: { limit?: number; offset?: number } = {}): Promise<{ messages: ApiMessageDto[]; total: number; limit: number; offset: number }> {
    const params = new URLSearchParams();
    if (query.limit) params.set('limit', String(query.limit));
    if (query.offset) params.set('offset', String(query.offset));
    const qs = params.toString();
    return request('/stars/' + starId + '/messages' + (qs ? '?' + qs : ''));
  },
  react(messageId: string, emoji: string): Promise<{ message: ApiMessageDto }> {
    return request('/messages/' + messageId + '/reactions', { method: 'POST', body: JSON.stringify({ emoji }) });
  },
  unreact(messageId: string): Promise<{ message: ApiMessageDto }> {
    return request('/messages/' + messageId + '/reactions', { method: 'DELETE' });
  },
  getReplies(messageId: string): Promise<{ replies: ApiReplyDto[] }> {
    return request('/messages/' + messageId + '/replies');
  },
  createReply(messageId: string, content: string): Promise<{ reply: ApiReplyDto }> {
    return request('/messages/' + messageId + '/replies', { method: 'POST', body: JSON.stringify({ content }) });
  },
  deleteReply(messageId: string, replyId: string): Promise<{ deleted: boolean }> {
    return request('/messages/' + messageId + '/replies/' + replyId, { method: 'DELETE' });
  },
  getNotifications(query: { limit?: number; offset?: number } = {}): Promise<{ notifications: ApiNotificationDto[]; total: number; limit: number; offset: number }> {
    const params = new URLSearchParams();
    if (query.limit) params.set('limit', String(query.limit));
    if (query.offset) params.set('offset', String(query.offset));
    const qs = params.toString();
    return request('/notifications' + (qs ? '?' + qs : ''));
  },
  getUnreadCount(): Promise<{ count: number }> {
    return request('/notifications/unread-count');
  },
  readAllNotifications(): Promise<{ read: boolean }> {
    return request('/notifications/read-all', { method: 'POST' });
  },
  searchMessages(q: string, query: { limit?: number; offset?: number } = {}): Promise<{ messages: ApiMessageDto[]; total: number; limit: number; offset: number }> {
    const params = new URLSearchParams();
    params.set('q', q);
    if (query.limit) params.set('limit', String(query.limit));
    if (query.offset) params.set('offset', String(query.offset));
    return request('/search?' + params.toString());
  },
};
