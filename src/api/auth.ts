import { api, setAccessToken, setRefreshHandler, ApiError } from './client';

const STORAGE_KEY = 'star-guestbook:auth';

interface AuthData {
  accessToken: string;
  refreshToken: string;
  user: { id: string; username: string };
}

let auth: AuthData | null = load();

function load(): AuthData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as AuthData;
    if (data && data.accessToken && data.refreshToken && data.user) {
      setAccessToken(data.accessToken);
      return data;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function persist(): void {
  if (auth) localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
  else localStorage.removeItem(STORAGE_KEY);
}

export function isLoggedIn(): boolean {
  return auth !== null;
}

export function currentUsername(): string | null {
  return auth?.user.username ?? null;
}

export async function login(username: string, password: string): Promise<void> {
  const r = await api.login(username, password);
  auth = { accessToken: r.tokens.accessToken, refreshToken: r.tokens.refreshToken, user: r.user };
  setAccessToken(auth.accessToken);
  persist();
}

export async function register(username: string, password: string): Promise<void> {
  const r = await api.register(username, password);
  auth = { accessToken: r.tokens.accessToken, refreshToken: r.tokens.refreshToken, user: r.user };
  setAccessToken(auth.accessToken);
  persist();
}

export async function logout(): Promise<void> {
  if (auth) {
    try { await api.logout(auth.refreshToken); } catch { /* ignore */ }
  }
  auth = null;
  setAccessToken(null);
  persist();
}

async function refresh(): Promise<boolean> {
  if (!auth) return false;
  try {
    const r = await api.refresh(auth.refreshToken);
    auth.accessToken = r.accessToken;
    auth.refreshToken = r.refreshToken;
    setAccessToken(auth.accessToken);
    persist();
    return true;
  } catch {
    auth = null;
    setAccessToken(null);
    persist();
    return false;
  }
}

export async function restoreSession(): Promise<boolean> {
  if (!auth) return false;
  try {
    const r = await api.me();
    auth.user = r.user;
    persist();
    return true;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return refresh();
    return false;
  }
}

setRefreshHandler(refresh);
