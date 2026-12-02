import type { ApiErrorBody, Wrapped } from './types';

/** The deployed API by default; set VITE_API_URL (e.g. http://localhost:3000) to use a local backend. */
export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || 'https://github-wrapped-backend.vercel.app';

export class ApiError extends Error {
  code: string;
  status: number;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new ApiError(0, 'network', "Couldn't reach the Wrapped server. Is it running?");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (body as ApiErrorBody | null)?.error;
    throw new ApiError(res.status, err?.code ?? 'unknown', err?.message ?? 'Something went wrong.');
  }
  return body as T;
}

export const fetchPublicWrapped = (username: string, year: number) =>
  request<Wrapped>(`/api/v1/wrapped/${encodeURIComponent(username)}?year=${year}`);

/** The viewer's own time zone: for their own story, every commit (including ones made on
 * github.com, which GitHub stamps in UTC) is placed on their local clock. */
const viewerTimeZone = () => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; }
};

export const fetchMyWrapped = (token: string, year: number) => {
  const tz = viewerTimeZone();
  return request<Wrapped>(`/api/v1/me/wrapped?year=${year}${tz ? `&tz=${encodeURIComponent(tz)}` : ''}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
};

export interface Features {
  signIn: boolean;
  /** 'github-app' = read-only, expiring tokens, private repos via installation; 'oauth-app' = scopes. */
  signInType: 'github-app' | 'oauth-app' | null;
  /** GitHub App only: where users add the app to their account or organisation. */
  installUrl: string | null;
}

export async function fetchFeatures(): Promise<Features> {
  try {
    const info = await request<{ features?: Partial<Features> }>('/');
    return {
      signIn: Boolean(info.features?.signIn),
      signInType: info.features?.signInType ?? (info.features?.signIn ? 'oauth-app' : null),
      installUrl: info.features?.installUrl ?? null,
    };
  } catch {
    return { signIn: false, signInType: null, installUrl: null };
  }
}

/**
 * Where "Sign in with GitHub" goes. `includePrivate` asks for private repository details too
 * (GitHub shows the user a read & write repo permission for that). The API only accepts
 * return URLs on its allowlist (OAUTH_SUCCESS_REDIRECT_URL).
 */
export function signInUrl({ includePrivate = false } = {}) {
  const params = new URLSearchParams({ redirect: `${window.location.origin}${window.location.pathname}` });
  if (includePrivate) params.set('private', '1');
  return `${API_URL}/auth/github?${params}`;
}

/** Whether a granted OAuth scope list includes private repository access. */
export const hasPrivateRepoScope = (scope: string | null) =>
  Boolean(scope && scope.split(/[\s,]+/).includes('repo'));

export async function revokeToken(token: string) {
  await fetch(`${API_URL}/auth/github/revoke`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
}

/** Wrapped season: December shows the current year, otherwise the year that just ended. */
export function defaultYear(now = new Date()) {
  const y = now.getFullYear();
  return now.getMonth() === 11 ? y : y - 1;
}

/* ------------------------------------------------------------------ usage stats */

export type ShareChannel = 'system' | 'download' | 'copy' | 'x' | 'whatsapp' | 'linkedin';
export type ShareTheme =
  | 'github-dark' | 'github-dimmed' | 'github-light' | 'github-blue' | 'github-halloween'
  | 'receipt' | 'midnight' | 'sunny' | 'coral' | 'mint';
export type ShareFormat = 'story' | 'post';

type UsageEvent =
  | { type: 'wrapped'; login: string; year: number; mode: 'public' | 'authenticated' }
  | { type: 'share'; login: string; channel: ShareChannel; theme: ShareTheme; format: ShareFormat };

/**
 * Fire-and-forget usage event (a Wrapped viewed, a card shared). `keepalive` lets it finish
 * even if the page navigates away (e.g. after tapping "Share on X"). Never throws.
 */
export function track(event: UsageEvent) {
  try {
    void fetch(`${API_URL}/api/v1/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* analytics must never break the app */
  }
}

export interface PublicStats { available: boolean; wrapped?: number; developers?: number; shares?: number }

export async function fetchPublicStats(): Promise<PublicStats> {
  try {
    return await request<PublicStats>('/api/v1/stats');
  } catch {
    return { available: false };
  }
}
