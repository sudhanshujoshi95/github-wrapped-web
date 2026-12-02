import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { CountUp, Item, Seq } from '../components/motion';
import { LockIcon } from '../components/icons';
import { EASE_OUT, fitFont, fmt, plural } from '../lib/format';
import type { SlideCard, Wrapped } from '../types';
import * as Q from './quips';
import { C, POSTER, type Theme } from './theme';
import { ClockDial, Confetti, Heatmap, LanguageStack, MonthBars, Ring, StreakStrip } from './viz';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT_MONTHS = MONTHS.map((m) => m.slice(0, 3).toUpperCase());
const day = (iso: string) => {
  const [, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}`;
};
const firstName = (w: Wrapped) => (w.profile.name || w.profile.login).split(' ')[0];

function hoursLabel(h: number | null) {
  if (h === null) return '—';
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m`;
  if (h < 48) return `${Math.round(h * 10) / 10}h`;
  return `${Math.round(h / 24)}d`;
}

/** How each part of the day reads in a sentence ("landed late at night"). */
const WHEN: Record<string, string> = {
  early: 'in the early morning (5–9 AM)',
  day: 'during the day (9 AM–5 PM)',
  evening: 'in the evening (5–10 PM)',
  night: 'late at night (10 PM–5 AM)',
};

const ARCHETYPE_EMOJI: Record<string, string> = {
  machine: '⚙️', collaborator: '🤝', reviewer: '🔍', builder: '🏗️', polyglot: '🌍',
  marathoner: '🏃', nightOwl: '🦉', openSource: '🪄', quiet: '🌙',
};
const BADGE_EMOJI: Record<string, string> = {
  'streak-master': '🔥', clockwork: '⏱️', 'weekend-warrior': '🏖️', 'night-owl': '🦉', 'early-bird': '🐦',
  polyglot: '🌍', 'merge-machine': '🚀', 'code-reviewer': '🔍', 'open-sourcerer': '🪄', 'team-player': '🤝',
  'bug-hunter': '🐛', builder: '🏗️', stargazer: '⭐', 'speed-run': '⚡',
};

const Label = ({ children }: { children: ReactNode }) => <Item className="mono label">✦ {children}</Item>;
/** The joke line under a stat: smaller, italic-free, lands after the number does. */
const Quip = ({ children, delay }: { children: ReactNode; delay?: number }) => (
  <motion.p className="quip" initial={{ opacity: 0, y: 10, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: -1 }} transition={{ delay: delay ?? 3.2, duration: 0.5 }}>
    {children}
  </motion.p>
);

/**
 * Shown on slides built from repository details. Private work GitHub won't describe is in the
 * totals but can't be in these breakdowns, so say so instead of looking wrong.
 */
function PrivateNote({ w, delay = 3.4 }: { w: Wrapped; delay?: number }) {
  const p = w.privateWork;
  if (!p?.detailsHidden) return null;
  const why = {
    public_lookup: 'Sign in to see more.',
    needs_private_access: 'Sign in with private repo access to include them.',
    app_not_installed: 'Install the app on the account or organisation that owns them.',
    reconstructed: '',
    organization_restricted: 'Their organizations haven’t approved this app.',
    unknown: '',
  }[p.reason ?? 'unknown'];
  return (
    <motion.p className="private-note" initial={{ opacity: 0 }} animate={{ opacity: 0.85 }} transition={{ delay }}>
      <LockIcon />
      <span>From repos this app can see. {fmt(p.contributions)} private {plural(p.contributions, 'contribution')} aren’t broken down here. {why}</span>
    </motion.p>
  );
}

/* ---------------------------------------------------------------- slides */

/** "Jan 1 – Dec 2" for the year so far; the last day comes from the heatmap (user's own dates). */
function periodLabel(w: Wrapped) {
  const last = w.calendar.heatmap.at(-1)?.date ?? w.meta.to.slice(0, 10);
  const [, m, d] = last.split('-').map(Number);
  return `Jan 1 – ${MONTHS[m - 1].slice(0, 3)} ${d}`;
}

export function Intro({ w }: { w: Wrapped }) {
  const year = String(w.meta.year);
  return (
    <>
      <Seq className="stack" delay={0.1}>
        {/* Leave room on the right for the avatar sticker. */}
        <Item className="mono label" style={{ maxWidth: 'calc(100% - 112px)', lineHeight: 1.6 }}>
          @{w.profile.login}<br />{w.meta.isCurrentYear ? `${year} so far · ${periodLabel(w)}` : `${year} edition`}
        </Item>
      </Seq>
      <motion.div
        className="sticker tape"
        style={{ position: 'absolute', right: 24, top: 92, width: 92, height: 92, borderRadius: 16, overflow: 'visible', background: C.paper }}
        initial={{ scale: 0, rotate: 30 }}
        animate={{ scale: 1, rotate: 6 }}
        transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.4 }}
      >
        <img src={w.profile.avatarUrl} alt="" width={86} height={86} style={{ borderRadius: 13, display: 'block' }} />
      </motion.div>
      {/* Two stacked lines of the year: as big as the width allows, but never more than ~40% of the height. */}
      <div className="display" style={{ fontSize: `min(${fitFont('20', 230, 0.8)}, 20dvh)`, marginTop: 18 }} aria-label={year}>
        {[year.slice(0, 2), year.slice(2)].map((part, i) => (
          <motion.div key={i} initial={{ y: 90, opacity: 0, rotate: i ? 3 : -3 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ delay: 0.3 + i * 0.25, duration: 0.9, ease: EASE_OUT }}>
            {part}
          </motion.div>
        ))}
      </div>
      <div className="grow" />
      <Seq delay={1.2}>
        <Item className="title display">Hey, {firstName(w)}.</Item>
        <Item className="caption" style={{ fontSize: 20, fontWeight: 700 }}>
          <CountUp value={w.calendar.totalContributions} delay={1.6} /> {plural(w.calendar.totalContributions, 'contribution')} across {fmt(w.calendar.activeDays)} active {plural(w.calendar.activeDays, 'day')}.
          {w.privateWork?.contributions > 0 && <><br />{fmt(w.privateWork.contributions)} of them in private repos.</>}
        </Item>
        <Item className="quip" style={{ marginTop: 10 }}>{Q.introLine(w)}</Item>
        {w.meta.isCurrentYear && (
          <Item style={{ fontSize: 12, marginTop: 10, opacity: 0.7, maxWidth: '78%' }}>
            Counts run from Jan 1. GitHub’s profile header counts the last 365 days, so it can show a different number.
          </Item>
        )}
      </Seq>
    </>
  );
}

export function PrivateWork({ w, card, th }: { w: Wrapped; card: SlideCard; th: Theme }) {
  const pct = w.privateWork.share >= 1 ? 100 : Math.min(99, Math.round(w.privateWork.share * 100));
  const visible = w.calendar.totalContributions - w.privateWork.contributions;
  return (
    <>
      <Seq>
        <Label>{card.title}</Label>
        <Item className="huge display" style={{ color: th.accent, fontSize: fitFont(fmt(w.privateWork.contributions), 170, 0.8) }}>
          <CountUp value={w.privateWork.contributions} />
        </Item>
        <Item className="title display">
          {w.privateWork.reason === 'reconstructed' ? 'contributions in private repos. 🔦' : 'contributions we’re not allowed to talk about. 🤫'}
        </Item>
      </Seq>
      <Quip>{Q.privateQuip(w)}</Quip>
      <div className="grow" />
      <div>
        <div style={{ display: 'flex', height: 30, borderRadius: 99, overflow: 'hidden', border: `3px solid ${th.fg}` }}>
          <motion.div
            style={{ width: `${pct}%`, background: th.accent, transformOrigin: 'left' }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 1, duration: 2.4, ease: EASE_OUT }}
          />
        </div>
        <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
          <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><LockIcon /> {pct}% private</span>
          <span style={{ opacity: 0.7 }}>{fmt(visible)} public</span>
        </div>
      </div>
    </>
  );
}

export function BusiestDay({ w }: { w: Wrapped }) {
  const b = w.calendar.busiestDay!;
  const [, m, d] = b.date.split('-').map(Number);
  const times = Math.round(b.count / Math.max(1, w.calendar.averagePerActiveDay));
  return (
    <>
      <Seq>
        <Label>Your biggest day</Label>
        <Item className="big display">{SHORT_MONTHS[m - 1]} {d}</Item>
        <Item className="title display" style={{ marginTop: 6 }}>{b.weekday}.</Item>
      </Seq>
      <motion.div
        className="sticker tape"
        style={{ alignSelf: 'flex-start', marginTop: 'min(26px, 3dvh)', background: C.sun, padding: 'min(14px, 1.8dvh) 18px', borderRadius: 16 }}
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: -4 }}
        transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.9 }}
      >
        <div className="display" style={{ fontSize: 'min(50px, 7dvh)' }}><CountUp value={b.count} delay={1.2} /></div>
        <div className="mono" style={{ marginTop: 4 }}>{plural(b.count, 'contribution')}{times > 1 ? ` · ${times}× usual` : ''}</div>
      </motion.div>
      <Quip delay={3.6}>{Q.busiestDayQuip(w)}</Quip>
      <div className="grow" />
      <Heatmap days={w.calendar.heatmap} highlight={b.date} />
    </>
  );
}

export function Streak({ w }: { w: Wrapped }) {
  const s = w.calendar.longestStreak;
  const current = w.calendar.currentStreak;
  return (
    <>
      <Seq>
        <Label>Longest streak</Label>
        <Item className="huge display"><CountUp value={s.length} /></Item>
        <Item className="title display">{plural(s.length, 'day')} in a row.</Item>
        <Item className="mono" style={{ marginTop: 14 }}>{day(s.start!)} → {day(s.end!)}</Item>
      </Seq>
      <div style={{ marginTop: 22 }}><StreakStrip length={s.length} /></div>
      <Quip>{Q.streakQuip(w)}</Quip>
      <div className="grow" />
      <Seq delay={4}>
        {current !== null && current > 1 && <Item className="caption" style={{ fontWeight: 700 }}>🔥 Still going: {current} days and counting.</Item>}
        {w.calendar.longestBreak && w.calendar.longestBreak.length > 6 && (
          <Item className="caption" style={{ fontSize: 15 }}>{Q.breakQuip(w.calendar.longestBreak.length)}</Item>
        )}
      </Seq>
    </>
  );
}

export function PeakSeason({ w }: { w: Wrapped }) {
  const m = w.calendar.busiestMonth!;
  return (
    <>
      <Seq>
        <Label>Peak season</Label>
        <Item className="big display" style={{ fontSize: fitFont(m.name, 120, 0.8) }}>{m.name}</Item>
        <Item className="caption"><CountUp value={m.total} delay={1} /> contributions in one month. You were on one.</Item>
      </Seq>
      {w.calendar.busiestWeekday && <Quip>{Q.weekdayQuip(w.calendar.busiestWeekday.name)}</Quip>}
      <div className="grow" />
      <MonthBars months={w.calendar.byMonth} />
      <Seq delay={3}>
        <Item className="mono" style={{ marginTop: 14 }}>{Math.round(w.calendar.weekendShare * 100)}% on weekends</Item>
      </Seq>
    </>
  );
}

export function TopLanguage({ w }: { w: Wrapped }) {
  const fav = w.languages.favourite!;
  return (
    <>
      <Seq>
        <Label>Language of the year</Label>
        <Item className="big display" style={{ fontSize: fitFont(fav.name, 120, 0.8) }}>{fav.name}</Item>
        <Item className="caption">{fav.percent}% of the code you worked on{w.languages.count > 1 ? `, out of ${w.languages.count} languages` : ''}.</Item>
      </Seq>
      <Quip delay={2}>{Q.languageQuip(fav.name)}</Quip>
      <div className="grow" />
      <LanguageStack languages={w.languages.top.slice(0, 5)} />
      <PrivateNote w={w} />
    </>
  );
}

export function TopRepo({ w }: { w: Wrapped }) {
  const top = w.repositories.top;
  const max = Math.max(1, top[0].commits);
  const [owner] = top[0].nameWithOwner.split('/');
  return (
    <>
      <Seq>
        <Label>Where you lived</Label>
        <Item className="title display word-break">
          <span style={{ opacity: 0.6 }}>{owner}/</span><wbr />
          <span style={{ fontSize: fitFont(top[0].name, 46, 0.78) }}>{top[0].name}</span>
        </Item>
        <Item className="caption"><CountUp value={top[0].commits} delay={1} /> {plural(top[0].commits, 'commit')}.</Item>
      </Seq>
      <Quip delay={2.8}>{Q.repoQuip(top[0].commits)}</Quip>
      <div className="grow" />
      <div>
        {top.slice(0, 5).map((r, i) => (
          <motion.div
            key={r.nameWithOwner}
            className="row"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.2 + i * 0.18, duration: 0.6, ease: EASE_OUT }}
          >
            <motion.span className="fill" initial={{ scaleX: 0 }} animate={{ scaleX: r.commits / max }} transition={{ delay: 1.6 + i * 0.18, duration: 1.4, ease: EASE_OUT }} />
            <span className="rank">0{i + 1}</span>
            <span className="name">{r.name}</span>
            {r.isPrivate && <LockIcon />}
            <small className="tabular">{fmt(r.commits)}</small>
          </motion.div>
        ))}
      </div>
      {w.repositories.contributedTo > 5 && (
        <Seq delay={2.8}><Item className="mono" style={{ marginTop: 8 }}>+ {w.repositories.contributedTo - 5} more repositories</Item></Seq>
      )}
      <PrivateNote w={w} />
    </>
  );
}

export function CommitClock({ w, th }: { w: Wrapped; th: Theme }) {
  const c = w.commitClock!;
  const article = /^[aeiou]/i.test(c.persona) ? 'an' : 'a';
  const fixLine = Q.fixQuip(c.messages.fixCommits);
  return (
    <>
      <Seq>
        <Item className="mono label" style={{ color: th.accent }}>✦ Your commit clock</Item>
        <Item className="title display">You’re {article} {c.persona}.</Item>
        <Item className="caption">{Math.round(c.dominantTimeOfDay.share * 100)}% of your commits landed {WHEN[c.dominantTimeOfDay.id] ?? `in the ${c.dominantTimeOfDay.label.toLowerCase()}`}.</Item>
      </Seq>
      <Quip delay={1.6}>{Q.personaQuip(c.persona)}</Quip>
      <div className="grow" style={{ display: 'grid', placeItems: 'center' }}>
        <ClockDial hourly={c.hourly} peak={c.peakHour.hour} label={c.peakHour.label} color={th.fg} accent={th.accent} />
      </div>
      <Seq delay={3}>
        <Item className="caption" style={{ fontSize: 15 }}>
          Favourite day: <b>{c.favouriteCommitDay}</b>
          {c.messages.topWords[0] && <> · most-used word: <b style={{ color: th.accent }}>“{c.messages.topWords[0].word}”</b></>}
        </Item>
        {fixLine && <Item className="caption" style={{ fontSize: 15, marginTop: 6 }}>{fixLine}</Item>}
      </Seq>
      <PrivateNote w={w} delay={3.6} />
    </>
  );
}

export function PullRequests({ w }: { w: Wrapped }) {
  const p = w.pullRequests!;
  const speed = Q.mergeSpeedQuip(p.medianHoursToMerge);
  return (
    <>
      <Seq>
        <Label>Pull requests</Label>
        <Item className="title display"><CountUp value={p.opened} delay={0.8} /> opened.<br /><CountUp value={p.merged} delay={1.4} /> merged.</Item>
      </Seq>
      <Quip delay={3.6}>{Q.prQuip(w)}</Quip>
      <div className="grow" style={{ display: 'grid', placeItems: 'center' }}>
        <Ring value={p.mergeRate}>
          <div>
            <div className="display" style={{ fontSize: 'min(56px, 7dvh)' }}><CountUp value={Math.round(p.mergeRate * 100)} delay={1} />%</div>
            <div className="mono" style={{ fontSize: 10, marginTop: 6 }}>Merge rate</div>
          </div>
        </Ring>
      </div>
      <Seq className="stat-grid" delay={2.4} gap={0.15}>
        <Item className="stat"><b>{hoursLabel(p.medianHoursToMerge)}</b><small>{speed ?? 'median merge'}</small></Item>
        <Item className="stat"><b className="tabular">+{fmt(p.linesAdded)}</b><small>lines added</small></Item>
        <Item className="stat"><b className="tabular">−{fmt(p.linesDeleted)}</b><small>lines deleted (heroically)</small></Item>
        <Item className="stat"><b>{fmt(p.toOpenSource)}</b><small>to open source</small></Item>
      </Seq>
      {w.meta.mode === 'public' && <PrivateNote w={w} />}
    </>
  );
}

export function BigNumber({ card, quip, children }: { card: SlideCard; quip?: string; children?: ReactNode }) {
  return (
    <>
      <Seq>
        <Label>{card.title}</Label>
        <Item className="huge display" style={typeof card.value === 'string' ? { fontSize: fitFont(card.value, 160, 0.8) } : { fontSize: fitFont(fmt(card.value), 170, 0.8) }}>
          {typeof card.value === 'number' ? <CountUp value={card.value} /> : card.value}
        </Item>
        {card.unit && <Item className="title display">{card.unit}</Item>}
        {card.caption && <Item className="caption">{card.caption}</Item>}
      </Seq>
      {quip && <Quip>{quip}</Quip>}
      <div className="grow" />
      {children}
    </>
  );
}

export function Rows({ rows }: { rows: { key: string; name: string; meta?: string }[] }) {
  return (
    <div>
      {rows.map((r, i) => (
        <motion.div
          key={r.key}
          className="row"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.6 + i * 0.15, duration: 0.5, ease: EASE_OUT }}
        >
          <span className="name">{r.name}</span>
          {r.meta && <small>{r.meta}</small>}
        </motion.div>
      ))}
    </div>
  );
}

export function Archetype({ w, th }: { w: Wrapped; th: Theme }) {
  const [stage, setStage] = useState(0); // 0 tease, 1 drumroll, 2 reveal
  useEffect(() => {
    const a = setTimeout(() => setStage(1), 1400);
    const b = setTimeout(() => setStage(2), 2900);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  const a = w.persona.archetype;
  return (
    <div className="grow stack center" style={{ perspective: 900 }}>
      <AnimatePresence mode="wait">
        {stage < 2 ? (
          <motion.div key={`tease-${stage}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 1.15 }}>
            <div className="mono" style={{ color: th.accent, marginBottom: 14 }}>✦ Your developer archetype</div>
            <div className="title display">{stage === 0 ? 'is…' : '🥁 drumroll, please…'}</div>
          </motion.div>
        ) : (
          <motion.div
            key="card"
            className="archetype-card sticker tape"
            initial={{ rotateY: 100, opacity: 0, scale: 0.8, rotate: 0 }}
            animate={{ rotateY: 0, opacity: 1, scale: 1, rotate: -3 }}
            transition={{ type: 'spring', stiffness: 110, damping: 13 }}
          >
            <span className="archetype-emoji">{ARCHETYPE_EMOJI[a.id] ?? '✨'}</span>
            <div className="mono" style={{ marginBottom: 10 }}>Certified</div>
            <div className="title display">{a.title}</div>
            <p className="caption" style={{ fontSize: 16 }}>{a.description}</p>
          </motion.div>
        )}
      </AnimatePresence>
      {stage === 2 && <Confetti />}
    </div>
  );
}

export function Badges({ w }: { w: Wrapped }) {
  const badges = w.persona.badges;
  return (
    <>
      <Seq>
        <Label>Badges</Label>
        <Item className="title display">{badges.length} {plural(badges.length, 'badge')} unlocked.</Item>
      </Seq>
      <Quip delay={1.4}>{Q.badgesQuip(badges.length)}</Quip>
      <div className="grow" style={{ display: 'grid', alignContent: 'center' }}>
        <div className="badges">
          {badges.slice(0, 9).map((b, i) => (
            <motion.div
              key={b.id}
              className="badge"
              title={b.description}
              style={{ background: POSTER[i % 6], color: POSTER[i % 6] === C.violet ? C.paper : C.ink }}
              initial={{ scale: 0, rotate: -25 }}
              animate={{ scale: 1, rotate: i % 2 ? 3 : -3 }}
              transition={{ delay: 1 + i * 0.22, type: 'spring', stiffness: 240, damping: 12 }}
            >
              <span aria-hidden>{BADGE_EMOJI[b.id] ?? '🏅'}</span>
              <small>{b.title}</small>
            </motion.div>
          ))}
        </div>
      </div>
    </>
  );
}

/** Receipt barcode from the heatmap: one bar per week, height = that week's contributions. */
function Barcode({ w }: { w: Wrapped }) {
  const weeks: number[] = [];
  w.calendar.heatmap.forEach((d, i) => { weeks[Math.floor(i / 7)] = (weeks[Math.floor(i / 7)] ?? 0) + d.count; });
  const max = Math.max(1, ...weeks);
  return (
    <div className="barcode" aria-hidden>
      {weeks.map((n, i) => <i key={i} style={{ height: `${18 + (n / max) * 82}%`, opacity: n ? 1 : 0.25 }} />)}
    </div>
  );
}

export function Summary({ w, onReplay, onNew }: { w: Wrapped; onReplay: () => void; onNew: () => void }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    const text = `My ${w.meta.year} on GitHub: ${fmt(w.calendar.totalContributions)} contributions, ${w.calendar.longestStreak.length}-day streak, ${w.persona.archetype.title}.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'GitHub Wrapped', text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* share sheet dismissed */
    }
  };

  const hiddenPRs = !w.pullRequests?.opened && w.privateWork?.share >= 0.5;
  const lines: [string, string][] = [
    ['Contributions', fmt(w.calendar.totalContributions)],
    ['Active days', fmt(w.calendar.activeDays)],
    ['Longest streak', `${w.calendar.longestStreak.length} ${plural(w.calendar.longestStreak.length, 'day')}`],
    ['Best month', w.calendar.busiestMonth?.name ?? '—'],
    ['Top language', w.languages.favourite?.name ?? '—'],
    ['Peak hour', w.commitClock?.peakHour.label ?? '—'],
    hiddenPRs
      ? ['Private work', `${w.privateWork.share >= 1 ? 100 : Math.min(99, Math.round(w.privateWork.share * 100))}%`]
      : ['PRs merged', fmt(w.pullRequests?.merged ?? 0)],
    ['Archetype', w.persona.archetype.title.replace(/^The /, '')],
  ];

  return (
    <div className="grow stack" style={{ justifyContent: 'center' }}>
      <motion.div
        className="receipt interactive"
        initial={{ y: -40, opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
        animate={{ y: 0, opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
        transition={{ duration: 1.6, ease: EASE_OUT }}
      >
        <div className="receipt-head">
          <div className="mono">✦ GitHub Wrapped · Receipt #{w.meta.year}</div>
          <div className="receipt-who">
            <img src={w.profile.avatarUrl} alt="" />
            <div style={{ minWidth: 0 }}>
              <div className="display" style={{ fontSize: 26 }}>My {w.meta.year}</div>
              <div className="mono" style={{ fontSize: 11, marginTop: 6, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                @{w.profile.login}
                {w.privateWork?.contributions > 0 && <span className="pill"><LockIcon /> incl. private</span>}
              </div>
            </div>
          </div>
        </div>
        <div className="receipt-body">
          {lines.map(([label, value], i) => (
            <motion.div key={label} className="receipt-line" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 + i * 0.14 }}>
              <span>{label}</span>
              <i aria-hidden />
              <b>{value}</b>
            </motion.div>
          ))}
          <motion.div className="receipt-total" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.9, type: 'spring', stiffness: 220, damping: 14 }}>
            <span>Total vibes</span>
            <b>IMMACULATE</b>
          </motion.div>
          <Barcode w={w} />
          <div className="mono receipt-foot">{Q.receiptFooter(w)}</div>
        </div>
      </motion.div>
      <div className="actions interactive">
        <button className="btn sun" onClick={share}>{copied ? 'Link copied!' : 'Share'}</button>
        <button className="btn ghost" onClick={onReplay}>↺ Replay</button>
        <button className="btn ghost" onClick={onNew}>New</button>
      </div>
      {w.meta.notes.length > 0 && (
        <details className="notes interactive">
          <summary className="mono">ⓘ How these numbers were counted</summary>
          <p>{w.meta.notes.join(' ')}</p>
        </details>
      )}
    </div>
  );
}
