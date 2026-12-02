import { motion } from 'motion/react';
import { useMemo } from 'react';
import { EASE_OUT, noise } from '../lib/format';
import type { Language, Named } from '../types';
import { C, POSTER, type ShapeSpec } from './theme';

/** Contribution grid in ink, two half-year rows; the busiest day pops in sun yellow. */
export function Heatmap({ days, highlight }: { days: { date: string; count: number }[]; highlight?: string }) {
  const cells = useMemo(() => {
    if (!days.length) return [];
    const max = Math.max(1, ...days.map((d) => d.count));
    const offset = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
    const pad = Array.from({ length: offset }, () => null);
    return [...pad, ...days].map((d, i) => {
      const col = Math.floor(i / 7);
      if (!d) return { key: `pad-${i}`, col, hot: false, bg: 'transparent', title: undefined };
      const hot = d.date === highlight;
      const level = d.count === 0 ? 0.1 : 0.32 + 0.68 * Math.sqrt(d.count / max);
      return {
        key: d.date,
        col,
        hot,
        title: `${d.date}: ${d.count}`,
        bg: hot ? C.sun : `rgba(27,16,48,${level.toFixed(2)})`,
      };
    });
  }, [days, highlight]);

  const halves = [cells.filter((c) => c.col < 27), cells.filter((c) => c.col >= 27)];
  return (
    <div className="heatmap-wrap" role="img" aria-label="Contribution heatmap for the year">
      {halves.map((half, h) => (
        <div key={h}>
          <div className="heatmap">
            {half.map((c) => (
              <i key={c.key} className={c.hot ? 'hot' : undefined} title={c.title} style={{ background: c.bg, ['--d' as string]: `${0.25 + c.col * 0.022}s` }} />
            ))}
          </div>
          <div className="mono" style={{ fontSize: 10, marginTop: 6, opacity: 0.7 }}>{h === 0 ? 'Jan — Jun' : 'Jul — Dec'}</div>
        </div>
      ))}
    </div>
  );
}

/** Twelve month bars growing from the floor; the peak month is a sun-yellow sticker. */
export function MonthBars({ months }: { months: Named[] }) {
  const max = Math.max(1, ...months.map((m) => m.total));
  const top = months.reduce((best, m, i) => (m.total > months[best].total ? i : best), 0);
  return (
    <div className="bars" role="img" aria-label="Contributions by month">
      {months.map((m, i) => (
        <div key={m.name} className={`bar ${i === top ? 'top' : ''}`}>
          <motion.div
            style={{ height: `${(m.total / max) * 100}%` }}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ delay: 0.5 + i * 0.06, duration: 0.7, ease: EASE_OUT }}
          />
          <small className="mono" style={{ fontSize: 10 }}>{m.name[0]}</small>
        </div>
      ))}
    </div>
  );
}

/** One stacked pill bar + legend; widths grow in from the left. */
export function LanguageStack({ languages }: { languages: Language[] }) {
  const total = languages.reduce((s, l) => s + l.percent, 0) || 1;
  return (
    <div>
      <motion.div className="langbar" initial={{ clipPath: 'inset(0 100% 0 0 round 999px)' }} animate={{ clipPath: 'inset(0 0% 0 0 round 999px)' }} transition={{ delay: 0.6, duration: 1.1, ease: EASE_OUT }}>
        {languages.map((l, i) => (
          <div key={l.name} style={{ width: `${(l.percent / total) * 100}%`, background: POSTER[i % POSTER.length] }} />
        ))}
      </motion.div>
      <div className="legend">
        {languages.map((l, i) => (
          <motion.div
            key={l.name}
            className="legend-row"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1 + i * 0.1, duration: 0.4 }}
          >
            <i style={{ background: POSTER[i % POSTER.length] }} />
            <span>{l.name}</span>
            <span className="tabular">{l.percent}%</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/** 24 spokes, one per hour, length = commits in that hour. */
export function ClockDial({ hourly, peak, label, color, accent }: { hourly: number[]; peak: number; label: string; color: string; accent: string }) {
  const max = Math.max(1, ...hourly);
  const size = 340;
  const c = size / 2;
  const inner = 50;
  const outer = 134;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} style={{ width: 'min(100%, 330px, 38dvh)', height: 'auto', display: 'block', margin: '0 auto' }} role="img" aria-label={`Commits by hour, peaking at ${label}`}>
      <circle cx={c} cy={c} r={outer + 8} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={2} strokeDasharray="2 6" />
      {hourly.map((count, h) => {
        const angle = (h / 24) * Math.PI * 2 - Math.PI / 2;
        const len = Math.max(inner + 4, inner + (outer - inner) * (count / max));
        return (
          <motion.line
            key={h}
            x1={c + Math.cos(angle) * inner}
            y1={c + Math.sin(angle) * inner}
            x2={c + Math.cos(angle) * len}
            y2={c + Math.sin(angle) * len}
            stroke={h === peak ? accent : color}
            strokeOpacity={h === peak ? 1 : 0.55}
            strokeWidth={h === peak ? 12 : 8}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 0.5 + h * 0.035, duration: 0.6, ease: EASE_OUT }}
          />
        );
      })}
      {[0, 6, 12, 18].map((h) => {
        const angle = (h / 24) * Math.PI * 2 - Math.PI / 2;
        return (
          <text key={h} x={c + Math.cos(angle) * (outer + 24)} y={c + Math.sin(angle) * (outer + 24) + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={color} fontFamily="'Space Mono', monospace">
            {h === 0 ? '12AM' : h === 12 ? '12PM' : h < 12 ? `${h}AM` : `${h - 12}PM`}
          </text>
        );
      })}
      <circle cx={c} cy={c} r={inner - 8} fill={accent} stroke={color} strokeWidth={3} />
      <text x={c} y={c + 7} textAnchor="middle" fontSize="21" fontWeight="800" fill={C.ink} fontFamily="'Bricolage Grotesque', sans-serif">{label}</text>
    </svg>
  );
}

/** Merge-rate ring in ink. */
export function Ring({ value, children }: { value: number; children?: React.ReactNode }) {
  const r = 84;
  return (
    <div style={{ position: 'relative', width: 'min(214px, 28dvh)', aspectRatio: '1', margin: '0 auto' }}>
      <svg viewBox="0 0 214 214" width="100%" height="100%" style={{ transform: 'rotate(-90deg)', display: 'block' }} aria-hidden>
        <circle cx="107" cy="107" r={r} fill="none" stroke={C.ink} strokeOpacity={0.15} strokeWidth="22" />
        <motion.circle
          cx="107"
          cy="107"
          r={r}
          fill="none"
          stroke={C.ink}
          strokeWidth="22"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: Math.min(1, Math.max(0.001, value)) }}
          transition={{ delay: 0.5, duration: 1.5, ease: EASE_OUT }}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>{children}</div>
    </div>
  );
}

/** One square per streak day, landing one after another. */
export function StreakStrip({ length }: { length: number }) {
  const shown = Math.min(length, 84);
  return (
    <div className="streak-strip" aria-hidden>
      {Array.from({ length: shown }, (_, i) => (
        <motion.i
          key={i}
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.6 + i * Math.min(0.05, 2.4 / shown), type: 'spring', stiffness: 420, damping: 16 }}
        />
      ))}
    </div>
  );
}

export function Confetti({ count = 40, delay = 0.2 }: { count?: number; delay?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: `${noise(i, 1) * 100}%`,
        color: POSTER[i % 6],
        rotate: noise(i, 2) * 720 - 360,
        drift: noise(i, 3) * 120 - 60,
        duration: 2.2 + noise(i, 4) * 1.8,
        delay: delay + noise(i, 5) * 0.6,
      })),
    [count, delay],
  );
  return (
    <div className="confetti" aria-hidden>
      {pieces.map((p, i) => (
        <motion.i
          key={i}
          style={{ left: p.left, background: p.color }}
          initial={{ y: -20, x: 0, rotate: 0 }}
          animate={{ y: 1000, x: p.drift, rotate: p.rotate }}
          transition={{ duration: p.duration, delay: p.delay, ease: 'easeIn' }}
        />
      ))}
    </div>
  );
}

/** 12-point starburst path centred in a size×size box. */
function burstPath(size: number, points = 12) {
  const c = size / 2;
  const outer = size / 2 - 4;
  const inner = outer * 0.72;
  let d = '';
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    d += `${i === 0 ? 'M' : 'L'}${(c + Math.cos(a) * r).toFixed(1)},${(c + Math.sin(a) * r).toFixed(1)}`;
  }
  return `${d}Z`;
}

function ShapeArt({ kind, color, size }: { kind: ShapeSpec['kind']; color: string; size: number }) {
  const stroke = { stroke: C.ink, strokeWidth: 3, strokeLinejoin: 'round' as const };
  if (kind === 'burst') {
    const d = burstPath(size);
    return (
      <svg width={size + 8} height={size + 8} viewBox={`0 0 ${size + 8} ${size + 8}`}>
        <path d={d} fill={C.ink} transform="translate(7 7)" />
        <path d={d} fill={color} {...stroke} />
      </svg>
    );
  }
  if (kind === 'squiggle') {
    const d = `M6,${size * 0.3} C${size * 0.25},0 ${size * 0.35},${size * 0.6} ${size * 0.55},${size * 0.3} S${size * 0.85},0 ${size - 6},${size * 0.3}`;
    return (
      <svg width={size} height={size * 0.6} viewBox={`0 0 ${size} ${size * 0.6}`} fill="none">
        <path d={d} stroke={color} strokeWidth={14} strokeLinecap="round" />
      </svg>
    );
  }
  const dims = kind === 'pill' ? { width: size, height: size * 0.46, borderRadius: 999 }
    : kind === 'circle' ? { width: size, height: size, borderRadius: '50%' }
      : { width: size, height: size, borderRadius: 18 };
  return <div className="sticker" style={{ ...dims, background: color }} />;
}

/** Stickers peeking in from the slide edges, bobbing gently. */
export function Shapes({ shapes }: { shapes: ShapeSpec[] }) {
  return (
    <>
      {shapes.map((sh, i) => (
        <motion.div
          key={i}
          className="shape"
          aria-hidden
          style={sh.pos}
          initial={{ opacity: 0, scale: 0.5, rotate: sh.rotate - 30 }}
          animate={{ opacity: 1, scale: 1, rotate: [sh.rotate, sh.rotate + 6, sh.rotate], y: [0, -8, 0] }}
          transition={{
            opacity: { duration: 0.4, delay: 0.3 + i * 0.1 },
            scale: { type: 'spring', stiffness: 180, damping: 12, delay: 0.3 + i * 0.1 },
            rotate: { duration: 6 + i, repeat: Infinity, ease: 'easeInOut' },
            y: { duration: 4.5 + i, repeat: Infinity, ease: 'easeInOut' },
          }}
        >
          <ShapeArt kind={sh.kind} color={sh.color} size={sh.size} />
        </motion.div>
      ))}
    </>
  );
}
