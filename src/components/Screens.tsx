import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError, fetchPublicStats, type PublicStats } from '../api';
import { EASE_OUT, noise } from '../lib/format';
import { GitHubIcon } from './icons';
import { LOADING_MESSAGES } from '../slides/quips';

const FIRST_YEAR = 2008;
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - FIRST_YEAR + 1 }, (_, i) => CURRENT_YEAR - i);
const LOADING_DELAYS = Array.from({ length: 98 }, (_, i) => `${(noise(i) * 1.8).toFixed(2)}s`);
// Hero: a fan of mini story cards (sample numbers, not anyone's real data).
const HERO_CARDS = [
  { label: 'Contributions', value: '1,337', note: 'elite, obviously', bg: 'var(--violet)', fg: 'var(--paper)', rotate: -9, pos: { left: '0%', top: '14%' } },
  { label: 'Longest streak', value: '42 days', note: 'touch grass? no.', bg: 'var(--sun)', fg: 'var(--ink)', rotate: 5, pos: { left: '30%', top: '2%' } },
  { label: 'Commit clock', value: 'Night Owl', note: 'peak hour: 2 AM', bg: 'var(--teal)', fg: 'var(--ink)', rotate: -3, pos: { left: '16%', top: '46%' } },
];
/** 14-point starburst in a 130×130 box. */
const BURST = Array.from({ length: 28 }, (_, i) => {
  const r = i % 2 ? 46 : 63;
  const a = (Math.PI * i) / 14 - Math.PI / 2;
  return `${i ? 'L' : 'M'}${(65 + Math.cos(a) * r).toFixed(1)},${(65 + Math.sin(a) * r).toFixed(1)}`;
}).join('') + 'Z';

const EXAMPLES = [
  { login: 'torvalds', blurb: 'Linux & git', bg: 'var(--sun)' },
  { login: 'gaearon', blurb: 'React core', bg: 'var(--coral)' },
  { login: 'sindresorhus', blurb: 'Open source machine', bg: 'var(--lavender)' },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE_OUT } },
};

/** Paper page with the brand bar on top and a footer. */
/** Site footer: credit, legal links and the GitHub disclaimer. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap site-footer-inner">
        <div className="credit">
          <span className="flag" aria-hidden>🇮🇳</span>
          <span>
            Made in India. Built by{' '}
            <a href="https://sjbuilds.dev" target="_blank" rel="noopener">SjBuilds</a>
          </span>
        </div>
        <nav className="footer-links mono" aria-label="Legal">
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <a href="https://sjbuilds.dev" target="_blank" rel="noopener">sjbuilds.dev ↗</a>
        </nav>
        <p className="fine-print">
          © {CURRENT_YEAR} SjBuilds. All rights reserved. GitHub Wrapped is an independent project, not affiliated
          with or endorsed by GitHub, Inc. “GitHub” is a trademark of GitHub, Inc.
        </p>
      </div>
    </footer>
  );
}

export function PageShell({ children, onHome, year, actions }: { children: ReactNode; onHome?: () => void; year?: number; actions?: ReactNode }) {
  return (
    <div className="page">
      <header className="wrap topbar">
        <button className="brand" onClick={onHome} aria-label="GitHub Wrapped home" disabled={!onHome} style={{ cursor: onHome ? 'pointer' : 'default' }}>
          <span className="logo" aria-hidden><svg viewBox="0 0 32 32"><rect x="7.0" y="7.0" width="5" height="5" rx="1.2" fill="#216e39" /><rect x="13.5" y="7.0" width="5" height="5" rx="1.2" fill="#40c463" /><rect x="20.0" y="7.0" width="5" height="5" rx="1.2" fill="#9be9a8" /><rect x="7.0" y="13.5" width="5" height="5" rx="1.2" fill="#30a14e" /><rect x="13.5" y="13.5" width="5" height="5" rx="1.2" fill="#216e39" /><rect x="20.0" y="13.5" width="5" height="5" rx="1.2" fill="#40c463" /><rect x="7.0" y="20.0" width="5" height="5" rx="1.2" fill="#9be9a8" /><rect x="13.5" y="20.0" width="5" height="5" rx="1.2" fill="#30a14e" /><rect x="20.0" y="20.0" width="5" height="5" rx="1.2" fill="#216e39" /></svg></span>
          GitHub Wrapped {year && <small>{year}</small>}
        </button>
        <span className="spacer" />
        <a className="toplink mono" href="https://sjbuilds.dev" target="_blank" rel="noopener">by SjBuilds ↗</a>
        {actions}
      </header>
      {children}
    </div>
  );
}

export function Landing({
  initialYear,
  signInEnabled,
  signInType,
  installUrl,
  signedIn,
  privateAccess,
  onLookup,
  onMine,
  onSignIn,
  onSignOut,
}: {
  initialYear: number;
  signInEnabled: boolean;
  signInType: 'github-app' | 'oauth-app' | null;
  installUrl: string | null;
  signedIn: boolean;
  privateAccess: boolean;
  onLookup: (username: string, year: number) => void;
  onMine: (year: number) => void;
  onSignIn: (includePrivate: boolean) => void;
  onSignOut: () => void;
}) {
  const [username, setUsername] = useState('');
  const [year, setYear] = useState(initialYear);
  const [includePrivate, setIncludePrivate] = useState(false);
  const [stats, setStats] = useState<PublicStats | null>(null);
  useEffect(() => { void fetchPublicStats().then(setStats); }, []);
  const clean = username.trim().replace(/^@/, '');
  const valid = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(clean);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (valid) onLookup(clean, year);
  };

  return (
    <PageShell
      year={year}
      actions={signInEnabled && (signedIn
        ? <button className="btn sun top-btn" onClick={() => onMine(year)}><GitHubIcon /> My {year}</button>
        : <button className="btn light top-btn" onClick={() => document.getElementById('signin')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}><GitHubIcon /> Sign in</button>)}
    >
      <main>
        <motion.section className="wrap hero" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.1 } } }}>
          <div>
            <motion.h1 className="display" variants={fadeUp}>
              Your GitHub year, <em>unwrapped</em>.
            </motion.h1>
            <motion.p className="lead" variants={fadeUp}>
              Type a username and we’ll replay the year: streaks, all-nighters, your favourite language,
              and the kind of developer you were. Gently roasted, lovingly animated.
            </motion.p>

            <motion.form className="search" onSubmit={submit} variants={fadeUp}>
              <label className="at" htmlFor="username">@</label>
              <input
                id="username"
                placeholder="github-username"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                aria-label="GitHub username"
              />
              <select value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Year">
                {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
              <button className="btn" type="submit" disabled={!valid}>Unwrap →</button>
            </motion.form>

            <motion.div className="links mono" variants={fadeUp}>
              <button onClick={() => onLookup('gaearon', year)}>Watch an example →</button>
              <a href="#examples">Featured profiles ↓</a>
            </motion.div>

            {signInEnabled && (
              <motion.div className="signin" id="signin" variants={fadeUp}>
                <div className="mono" style={{ marginBottom: 12 }}>Your own year · private work included</div>
                {signedIn ? (
                  <>
                    <div className="signin-row">
                      <button className="btn sun" onClick={() => onMine(year)}><GitHubIcon /> Unwrap my {year}</button>
                      <button className="btn ghost" onClick={onSignOut}>Sign out</button>
                    </div>
                    {signInType === 'github-app' ? (
                      <p className="access-line">
                        Private work counts in your totals. For private repo details too,{' '}
                        {installUrl
                          ? <a className="link" href={installUrl}>install the app on your account or organisation</a>
                          : 'install the app on your account or organisation'}
                        {' '}(read-only). You can remove it any time.
                      </p>
                    ) : (
                      <p className="access-line">
                        {privateAccess ? (
                          <>✓ Private repository details included.</>
                        ) : (
                          <>
                            Private work counts in your totals.{' '}
                            <button className="link" onClick={() => onSignIn(true)}>Add private repo details</button>
                          </>
                        )}
                      </p>
                    )}
                  </>
                ) : signInType === 'github-app' ? (
                  <>
                    <button className="btn light" onClick={() => onSignIn(false)}><GitHubIcon /> Sign in with GitHub</button>
                    <p className="check-note">
                      <b>Read-only.</b> We can't change anything on your account, and the sign-in expires after 8 hours.
                      Your token is never stored on our servers.
                    </p>
                  </>
                ) : (
                  <>
                    <button className="btn light" onClick={() => onSignIn(includePrivate)}><GitHubIcon /> Sign in with GitHub</button>
                    <label className="check">
                      <input type="checkbox" checked={includePrivate} onChange={(e) => setIncludePrivate(e.target.checked)} />
                      <span>
                        Also include private repo details
                        <small>
                          Top repos, languages and commit times from private repos. GitHub will ask for read &amp; write
                          access to your repositories (there's no read-only option). We only read, and your token is never stored.
                        </small>
                      </span>
                    </label>
                  </>
                )}
              </motion.div>
            )}
          </div>

          <motion.div className="hero-art" variants={fadeUp} aria-hidden>
            {HERO_CARDS.map((card, i) => (
              <motion.div
                key={card.label}
                className="hero-card sticker tape"
                style={{ background: card.bg, color: card.fg, ...card.pos }}
                initial={{ opacity: 0, y: 60, rotate: 0 }}
                animate={{ opacity: 1, y: [0, -6, 0], rotate: card.rotate }}
                transition={{
                  opacity: { delay: 0.3 + i * 0.18, duration: 0.4 },
                  rotate: { delay: 0.3 + i * 0.18, type: 'spring', stiffness: 140, damping: 12 },
                  y: { delay: 1.2 + i * 0.4, duration: 4 + i, repeat: Infinity, ease: 'easeInOut' },
                }}
              >
                <span className="mono">{card.label}</span>
                <b className="display">{card.value}</b>
                <small>{card.note}</small>
              </motion.div>
            ))}
            <motion.div
              className="year-burst"
              initial={{ scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 360 }}
              transition={{ scale: { type: 'spring', stiffness: 200, damping: 11, delay: 1 }, rotate: { duration: 40, repeat: Infinity, ease: 'linear' } }}
            >
              <svg viewBox="0 0 140 140" width="100%" height="100%">
                <path d={BURST} fill="var(--ink)" transform="translate(5 5)" />
                <path d={BURST} fill="var(--coral)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
              </svg>
              <span className="display">{year}</span>
            </motion.div>
          </motion.div>
        </motion.section>

        <section className="band" id="examples">
          <div className="wrap">
            <div className="mono label">Examples</div>
            {stats?.available && (stats.developers ?? 0) > 0 && (
              <div className="counter">
                <span className="display counter-number">{(stats.developers ?? 0).toLocaleString('en-US')}+</span>
                <span className="counter-label">developers unwrapped their year here{(stats.shares ?? 0) > 0 ? `, ${(stats.shares ?? 0).toLocaleString('en-US')} cards shared` : ''}.</span>
              </div>
            )}
            <h2 className="display">Peek at someone else’s year.</h2>
            <p>Public profiles, public data, zero judgement (okay, a little). Tap one to watch the whole story.</p>
            <div className="examples">
              {EXAMPLES.map((ex) => (
                <button key={ex.login} className="example" style={{ background: ex.bg }} onClick={() => onLookup(ex.login, year)}>
                  <img src={`https://github.com/${ex.login}.png?size=104`} alt="" width={52} height={52} loading="lazy" />
                  <span>
                    <b>@{ex.login}</b>
                    <small>{ex.blurb}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </PageShell>
  );
}

const MESSAGES = LOADING_MESSAGES;

export function Loading({ label }: { label: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => (n + 1) % MESSAGES.length), 1600);
    return () => window.clearInterval(t);
  }, []);

  return (
    <PageShell>
      <div className="center-screen loading" role="status" aria-live="polite">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="loading-grid" aria-hidden>
            {LOADING_DELAYS.map((d, n) => <i key={n} style={{ animationDelay: d }} />)}
          </div>
          <h2 className="display">Unwrapping {label}</h2>
          <AnimatePresence mode="wait">
            <motion.p key={i} className="mono" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 0.7, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              {MESSAGES[i]}
            </motion.p>
          </AnimatePresence>
        </motion.div>
      </div>
    </PageShell>
  );
}

const ERROR_COPY: Record<string, [string, string]> = {
  user_not_found: ['404: human not found', 'No GitHub user with that name. Typo, or a very well-hidden developer?'],
  invalid_username: ['Hmm, that name', 'That doesn’t look like a GitHub username.'],
  rate_limited: ['Easy there, speedrunner', 'Too many requests in a short time. Stretch, hydrate, try again in a minute.'],
  github_rate_limited: ['GitHub needs a nap', 'We hit GitHub’s rate limit. Give it a few minutes to recover.'],
  invalid_token: ['Session expired', 'Your GitHub sign-in expired. Sign in again to see your own year.'],
  access_denied: ['Cold feet?', 'You cancelled the GitHub sign-in. No hard feelings: public profiles still work.'],
  invalid_redirect: ['Sign-in isn’t set up for this address', 'Ask the site owner to add this URL to OAUTH_SUCCESS_REDIRECT_URL.'],
  network: ['The server ghosted us', 'The Wrapped API isn’t answering right now. Try again in a moment.'],
};

export function ErrorView({ error, onBack }: { error: ApiError; onBack: () => void }) {
  const [title, body] = ERROR_COPY[error.code] ?? ['Something broke', error.message];
  return (
    <PageShell onHome={onBack}>
      <div className="center-screen">
        <motion.div
          className="error-card sticker"
          role="alert"
          initial={{ opacity: 0, scale: 0.9, rotate: -8 }}
          animate={{ opacity: 1, scale: 1, rotate: -1.5 }}
          transition={{ type: 'spring', stiffness: 200, damping: 14 }}
        >
          <div className="mono" style={{ marginBottom: 12, color: 'var(--tangerine)' }}>Error · {error.code}</div>
          <h2 className="display">{title}</h2>
          <p>{body}</p>
          <button className="btn" onClick={onBack} autoFocus>← Back</button>
        </motion.div>
      </div>
    </PageShell>
  );
}
