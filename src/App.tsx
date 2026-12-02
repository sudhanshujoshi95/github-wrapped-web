import { MotionConfig } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApiError, defaultYear, fetchFeatures, fetchMyWrapped, fetchPublicWrapped, hasPrivateRepoScope, revokeToken, signInUrl,
  type Features,
  track,
} from './api';
import { ErrorView, Landing, Loading } from './components/Screens';
import { setPageMeta, SITE_TITLE } from './seo';
import { music } from './lib/music';
import { PrivacyPolicy, TermsOfUse } from './components/Legal';
import { Story } from './components/Story';
import type { Wrapped } from './types';

type Target = { kind: 'user'; username: string; year: number } | { kind: 'me'; year: number };
type View =
  | { kind: 'landing' }
  | { kind: 'loading'; label: string }
  | { kind: 'story'; wrapped: Wrapped }
  | { kind: 'error'; error: ApiError };

const TOKEN_KEY = 'gw_token';
const SCOPE_KEY = 'gw_scope';
const EXPIRES_KEY = 'gw_expires';

// The token lives only for this tab. sessionStorage can throw (private mode, blocked storage);
// treat that as "not signed in".
const storage = {
  /** The token, or null once it has expired (GitHub App tokens last 8 hours). */
  get: () => {
    try {
      const expires = Number(sessionStorage.getItem(EXPIRES_KEY));
      if (expires && Date.now() > expires) {
        storage.clear();
        return null;
      }
      return sessionStorage.getItem(TOKEN_KEY);
    } catch { return null; }
  },
  scope: () => { try { return sessionStorage.getItem(SCOPE_KEY); } catch { return null; } },
  set: (token: string, scope: string, expiresInSeconds: number | null) => {
    try {
      sessionStorage.setItem(TOKEN_KEY, token);
      sessionStorage.setItem(SCOPE_KEY, scope);
      // Forget it a minute early rather than send a token GitHub is about to reject.
      if (expiresInSeconds) sessionStorage.setItem(EXPIRES_KEY, String(Date.now() + (expiresInSeconds - 60) * 1000));
      else sessionStorage.removeItem(EXPIRES_KEY);
    } catch { /* ignore */ }
  },
  clear: () => {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(SCOPE_KEY);
      sessionStorage.removeItem(EXPIRES_KEY);
    } catch { /* ignore */ }
  },
};

/** Reads ?u=name&year=2025 or ?me=1 so a Wrapped link can be shared and reopened. */
function targetFromUrl(): Target | null {
  const params = new URLSearchParams(window.location.search);
  const year = Number(params.get('year')) || defaultYear();
  const username = params.get('u');
  if (username) return { kind: 'user', username, year };
  if (params.get('me')) return { kind: 'me', year };
  return null;
}

function urlFor(target: Target | null) {
  if (!target) return window.location.pathname;
  const params: Record<string, string> = target.kind === 'user'
    ? { u: target.username, year: String(target.year) }
    : { me: '1', year: String(target.year) };
  return `${window.location.pathname}?${new URLSearchParams(params)}`;
}

/**
 * Coming back from GitHub sign-in, the API redirects to us with #access_token=… or #error=….
 * Read it once at startup and strip it from the address bar so it isn't kept in history.
 */
function readSignInRedirect(): { token: string | null; error: string | null } {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const token = hash.get('access_token');
  const error = hash.get('error');
  if (error) window.history.replaceState(null, '', window.location.pathname + window.location.search);
  // Drop the token from the address bar, and leave a reloadable link to the signed-in story.
  if (token) window.history.replaceState(null, '', `${window.location.pathname}?${new URLSearchParams({ me: '1', year: String(defaultYear()) })}`);
  if (token) storage.set(token, hash.get('scope') ?? '', Number(hash.get('expires_in')) || null);
  return { token, error };
}
const signInRedirect = readSignInRedirect();

const loadingLabel = (t: Target) => (t.kind === 'user' ? `@${t.username}'s ${t.year}` : `your ${t.year}`);

// What to show first: a sign-in result, a shared link (?u=…), or the landing page.
const initialTarget: Target | null = signInRedirect.token
  ? { kind: 'me', year: defaultYear() }
  : signInRedirect.error ? null : targetFromUrl();

function initialView(): View {
  if (signInRedirect.error) {
    const code = signInRedirect.error === 'access_denied' ? 'access_denied' : 'oauth';
    return { kind: 'error', error: new ApiError(401, code, `GitHub sign-in didn't complete (${signInRedirect.error}).`) };
  }
  return initialTarget ? { kind: 'loading', label: loadingLabel(initialTarget) } : { kind: 'landing' };
}

/** /privacy and /terms are plain pages (Vercel rewrites them to index.html). */
const LEGAL_PAGE = (() => {
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === '/privacy' ? 'privacy' : path === '/terms' ? 'terms' : null;
})();
const goHome = () => { window.location.href = '/'; };

export default function App() {
  const [view, setView] = useState<View>(initialView);
  const [token, setToken] = useState<string | null>(() => storage.get());
  const [privateAccess, setPrivateAccess] = useState(() => hasPrivateRepoScope(storage.scope()));
  const [features, setFeatures] = useState<Features>({ signIn: false, signInType: null, installUrl: null });
  const requestId = useRef(0);

  /** Fetches a Wrapped and shows it; a newer request makes older ones drop their result. */
  const load = useCallback(async (target: Target, auth: string | null) => {
    const id = ++requestId.current;
    try {
      if (target.kind === 'me' && !auth) throw new ApiError(401, 'invalid_token', 'Please sign in.');
      const wrapped = target.kind === 'user'
        ? await fetchPublicWrapped(target.username, target.year)
        : await fetchMyWrapped(auth!, target.year);
      if (id === requestId.current) {
        setView({ kind: 'story', wrapped });
        track({ type: 'wrapped', login: wrapped.profile.login, year: wrapped.meta.year, mode: wrapped.meta.mode });
      }
    } catch (err) {
      if (id !== requestId.current) return;
      const error = err instanceof ApiError ? err : new ApiError(0, 'unknown', String(err));
      if (error.code === 'invalid_token') {
        storage.clear();
        setToken(null);
        setPrivateAccess(false);
      }
      setView({ kind: 'error', error });
    }
  }, []);

  const open = useCallback((target: Target, auth: string | null, push = true) => {
    // Clicks on "Unwrap" count as permission to play sound once the story starts.
    if (push) music.unlock();
    if (push) window.history.pushState(null, '', urlFor(target));
    setView({ kind: 'loading', label: loadingLabel(target) });
    void load(target, auth);
  }, [load]);

  const home = useCallback(() => {
    requestId.current += 1;
    window.history.pushState(null, '', urlFor(null));
    setView({ kind: 'landing' });
  }, []);

  useEffect(() => {
    fetchFeatures().then(setFeatures);
    if (initialTarget) void load(initialTarget, storage.get());
  }, [load]);

  // Browser back/forward moves between the landing page and Wrapped links.
  useEffect(() => {
    const onPop = () => {
      const t = targetFromUrl();
      if (t) open(t, storage.get(), false);
      else {
        requestId.current += 1;
        setView({ kind: 'landing' });
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [open]);

  // Tab title + canonical link for whatever is on screen.
  useEffect(() => {
    if (LEGAL_PAGE === 'privacy') return setPageMeta('Privacy Policy · GitHub Wrapped', '/privacy');
    if (LEGAL_PAGE === 'terms') return setPageMeta('Terms of Use · GitHub Wrapped', '/terms');
    if (view.kind === 'story') {
      const { profile, meta } = view.wrapped;
      return setPageMeta(`@${profile.login}'s ${meta.year} GitHub Wrapped`);
    }
    if (view.kind === 'loading') return setPageMeta(`Unwrapping ${view.label}… · GitHub Wrapped`);
    setPageMeta(SITE_TITLE);
  }, [view]);

  const signOut = async () => {
    if (token) await revokeToken(token);
    storage.clear();
    setToken(null);
    setPrivateAccess(false);
  };

  if (LEGAL_PAGE === 'privacy') return <PrivacyPolicy onHome={goHome} />;
  if (LEGAL_PAGE === 'terms') return <TermsOfUse onHome={goHome} />;

  return (
    <MotionConfig reducedMotion="user">
      {view.kind === 'landing' && (
        <Landing
          initialYear={defaultYear()}
          signInEnabled={features.signIn}
          signInType={features.signInType}
          installUrl={features.installUrl}
          signedIn={Boolean(token)}
          privateAccess={privateAccess}
          onLookup={(username, year) => open({ kind: 'user', username, year }, token)}
          onMine={(year) => open({ kind: 'me', year }, token)}
          onSignIn={(includePrivate) => { window.location.href = signInUrl({ includePrivate }); }}
          onSignOut={signOut}
        />
      )}
      {view.kind === 'loading' && <Loading label={view.label} />}
      {view.kind === 'error' && <ErrorView error={view.error} onBack={home} />}
      {view.kind === 'story' && (
        <Story key={view.wrapped.meta.generatedAt + view.wrapped.meta.username} wrapped={view.wrapped} onExit={home} />
      )}
    </MotionConfig>
  );
}
