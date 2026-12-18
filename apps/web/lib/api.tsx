'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export type Role = { role: string; templeId: string | null };
export type SessionUser = { id: string; fullName: string; email?: string | null; phone?: string | null; roles: Role[] };

// Access token lives only in memory; the refresh token is an httpOnly cookie set by the API.
let accessToken: string | null = null;

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

async function raw<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...init.headers,
    },
    });
  } catch {
    // Network error: API not running, wrong NEXT_PUBLIC_API_URL, or blocked by CORS.
    throw new ApiError(0, "Can't reach the Koviloka server. Please check it is running and try again.", 'OFFLINE');
  }
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const msg = Array.isArray(body?.message) ? body.message.join(', ') : body?.message?.message ?? body?.message;
    throw new ApiError(res.status, msg ?? 'Something went wrong.', body?.message?.code ?? body?.code);
  }
  return body as T;
}

/** Calls the API; on 401 tries one silent refresh, then retries. */
export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    return await raw<T>(path, init);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && !path.startsWith('/auth/')) {
      const ok = await refreshSession();
      if (ok) return raw<T>(path, init);
    }
    throw e;
  }
}

let refreshing: Promise<SessionUser | null> | null = null;
async function refreshSession(): Promise<SessionUser | null> {
  refreshing ??= raw<{ accessToken: string; user: SessionUser }>('/auth/refresh', { method: 'POST' })
    .then((r) => {
      accessToken = r.accessToken;
      listeners.forEach((l) => l(r.user));
      return r.user;
    })
    .catch(() => {
      accessToken = null;
      listeners.forEach((l) => l(null));
      return null;
    })
    .finally(() => (refreshing = null));
  return refreshing;
}

const listeners = new Set<(u: SessionUser | null) => void>();

type AuthCtx = {
  user: SessionUser | null;
  loading: boolean;
  setSession: (token: string, user: SessionUser) => void;
  refresh: () => Promise<SessionUser | null>;
  logout: () => Promise<void>;
  hasRole: (role: string, templeId?: string) => boolean;
};
const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listeners.add(setUser);
    refreshSession().finally(() => setLoading(false));
    return () => void listeners.delete(setUser);
  }, []);

  const setSession = useCallback((token: string, u: SessionUser) => {
    accessToken = token;
    setUser(u);
  }, []);

  const logout = useCallback(async () => {
    await raw('/auth/logout', { method: 'POST' }).catch(() => undefined);
    accessToken = null;
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (role: string, templeId?: string) =>
      !!user?.roles.some(
        (r) => r.role === 'SUPER_ADMIN' || (r.role === role && (templeId ? r.templeId === templeId : true)),
      ),
    [user],
  );

  return (
    <Ctx.Provider value={{ user, loading, setSession, refresh: refreshSession, logout, hasRole }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth must be inside AuthProvider');
  return c;
}

export const rupees = (minor: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(minor / 100);
