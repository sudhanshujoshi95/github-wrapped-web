import { fmt, plural } from '../lib/format';
import type { Wrapped } from '../types';

/**
 * Share card in GitHub's own visual language: profile header, stat boxes, a language bar in
 * GitHub's language colours, the top repo as a pinned-repo box, and the full contribution
 * graph at the bottom, drawn the way GitHub draws it (with month labels and the Less/More
 * legend).
 */

export interface GitHubPalette {
  page: string;
  card: string;
  box: string;
  border: string;
  text: string;
  muted: string;
  link: string;
  accent: string; // big number
  graph: [string, string, string, string, string]; // level 0 (empty) → 4
}

export const GITHUB_PALETTES = {
  'github-dark': {
    page: '#010409', card: '#0d1117', box: '#151b23', border: '#30363d', text: '#f0f6fc', muted: '#9198a1', link: '#4493f8', accent: '#3fb950',
    graph: ['#151b23', '#033a16', '#196c2e', '#2ea043', '#56d364'],
  },
  'github-dimmed': {
    page: '#1c2128', card: '#22272e', box: '#2d333b', border: '#444c56', text: '#cdd9e5', muted: '#768390', link: '#539bf5', accent: '#57ab5a',
    graph: ['#2d333b', '#1b4721', '#2b6a30', '#46954a', '#6bc46d'],
  },
  'github-light': {
    page: '#f6f8fa', card: '#ffffff', box: '#f6f8fa', border: '#d1d9e0', text: '#1f2328', muted: '#59636e', link: '#0969da', accent: '#1a7f37',
    graph: ['#eff2f5', '#aceebb', '#4ac26b', '#2da44e', '#116329'],
  },
  'github-blue': {
    page: '#010409', card: '#0d1117', box: '#151b23', border: '#30363d', text: '#f0f6fc', muted: '#9198a1', link: '#4493f8', accent: '#79c0ff',
    graph: ['#151b23', '#0c2d6b', '#1158c7', '#388bfd', '#79c0ff'],
  },
  'github-halloween': {
    page: '#010409', card: '#0d1117', box: '#151b23', border: '#30363d', text: '#f0f6fc', muted: '#9198a1', link: '#4493f8', accent: '#fa7a18',
    graph: ['#151b23', '#631c03', '#bd561d', '#fa7a18', '#fddf68'],
  },
} satisfies Record<string, GitHubPalette>;

export type GitHubThemeId = keyof typeof GITHUB_PALETTES;

const SANS = '"DM Sans", -apple-system, "Segoe UI", system-ui, sans-serif';
const MONO = '"Space Mono", ui-monospace, SFMono-Regular, monospace';
const DISPLAY = '"Bricolage Grotesque", "Arial Black", sans-serif';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ARCHETYPE_EMOJI: Record<string, string> = {
  machine: '⚙️', collaborator: '🤝', reviewer: '🔍', builder: '🏗️', polyglot: '🌍',
  marathoner: '🏃', nightOwl: '🦉', openSource: '🪄', quiet: '🌙',
};

function fit(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, size: number, maxWidth: number, min = 16) {
  let px = size;
  ctx.font = font(px);
  while (px > min && ctx.measureText(text).width > maxWidth) {
    px -= 2;
    ctx.font = font(px);
  }
  return px;
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | null, stroke: string | null, line = 3) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = line; ctx.strokeStyle = stroke; ctx.stroke(); }
}

/** GitHub-style levels: quartiles of the non-zero days, so one huge day doesn't flatten the rest. */
function levels(days: { count: number }[]) {
  const sorted = days.map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b);
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 0;
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  return (c: number) => (c <= 0 ? 0 : c <= q1 ? 1 : c <= q2 ? 2 : c <= q3 ? 3 : 4);
}

/** The repo icon GitHub shows next to repository names. */
function repoIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, s / 10);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(x, y, s * 0.78, s, s * 0.12);
  ctx.moveTo(x + s * 0.18, y);
  ctx.lineTo(x + s * 0.18, y + s);
  ctx.stroke();
  ctx.restore();
}

export interface GitHubCardOptions {
  w: Wrapped;
  palette: GitHubPalette;
  story: boolean;
  W: number;
  H: number;
  avatar: HTMLImageElement | null;
  siteHost: string;
}

export function drawGitHubCard(ctx: CanvasRenderingContext2D, { w, palette: p, story, W, H, avatar, siteHost }: GitHubCardOptions) {
  ctx.fillStyle = p.page;
  ctx.fillRect(0, 0, W, H);

  // Header line above the card
  ctx.fillStyle = p.muted;
  ctx.font = `700 ${story ? 30 : 26}px ${MONO}`;
  const header = `✦ GITHUB WRAPPED · ${w.meta.year}`;
  ctx.fillText(header, (W - ctx.measureText(header).width) / 2, story ? 120 : 70);

  const cx = 56;
  const cy = story ? 170 : 104;
  const cw = W - 112;
  const ch = story ? 1470 : 1010;
  box(ctx, cx, cy, cw, ch, 28, p.card, p.border, 3);
  const pad = story ? 52 : 44;
  const left = cx + pad;
  const inner = cw - pad * 2;
  let y = cy + pad;

  // Profile header: avatar, name, @login, private label
  const av = story ? 132 : 104;
  ctx.save();
  ctx.beginPath();
  ctx.arc(left + av / 2, y + av / 2, av / 2, 0, Math.PI * 2);
  ctx.clip();
  if (avatar) ctx.drawImage(avatar, left, y, av, av);
  else { ctx.fillStyle = p.box; ctx.fillRect(left, y, av, av); }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(left + av / 2, y + av / 2, av / 2, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = p.border;
  ctx.stroke();

  const nx = left + av + 32;
  const name = w.profile.name || w.profile.login;
  ctx.fillStyle = p.text;
  const npx = fit(ctx, name, (px) => `700 ${px}px ${SANS}`, story ? 58 : 48, inner - av - 32);
  ctx.font = `700 ${npx}px ${SANS}`;
  ctx.fillText(name, nx, y + av / 2 - (story ? 6 : 4));
  ctx.fillStyle = p.muted;
  ctx.font = `500 ${story ? 32 : 28}px ${SANS}`;
  ctx.fillText(w.profile.login, nx, y + av / 2 + (story ? 36 : 30));
  if ((w.privateWork?.contributions ?? 0) > 0) {
    const label = 'Incl. private';
    ctx.font = `600 ${story ? 22 : 20}px ${SANS}`;
    const lw = ctx.measureText(label).width + 28;
    const lx = nx + ctx.measureText(w.profile.login).width * ((story ? 32 : 28) / (story ? 22 : 20)) + 18;
    if (lx + lw < left + inner) {
      box(ctx, lx, y + av / 2 + (story ? 8 : 6), lw, story ? 38 : 34, 19, null, p.border, 2);
      ctx.fillStyle = p.muted;
      ctx.fillText(label, lx + 14, y + av / 2 + (story ? 34 : 30));
    }
  }
  y += av + (story ? 56 : 40);

  // Big number
  const total = fmt(w.calendar.totalContributions);
  ctx.fillStyle = p.accent;
  const bpx = fit(ctx, total, (px) => `800 ${px}px ${DISPLAY}`, story ? 168 : 128, inner);
  ctx.font = `800 ${bpx}px ${DISPLAY}`;
  ctx.fillText(total, left - 4, y + bpx * 0.78);
  y += bpx * 0.78 + (story ? 50 : 40);
  ctx.fillStyle = p.text;
  ctx.font = `500 ${story ? 36 : 30}px ${SANS}`;
  ctx.fillText(`contributions in ${w.meta.year} · ${fmt(w.calendar.activeDays)} active days`, left, y);
  y += story ? 42 : 30;

  // Stat boxes (3 × 2)
  const hiddenPRs = !w.pullRequests?.opened && (w.privateWork?.share ?? 0) >= 0.5;
  const stats = [
    { label: 'Longest streak', value: `${w.calendar.longestStreak.length} ${plural(w.calendar.longestStreak.length, 'day')}` },
    { label: 'Best month', value: w.calendar.busiestMonth?.name.slice(0, 3) ?? '—' },
    { label: 'Peak hour', value: w.commitClock?.peakHour.label ?? '—' },
    hiddenPRs
      ? { label: 'Private work', value: `${Math.min(99, Math.round(w.privateWork.share * 100))}%` }
      : { label: 'PRs merged', value: fmt(w.pullRequests?.merged ?? 0) },
    { label: 'Commits', value: fmt(w.summary.commits) },
    { label: 'Reviews', value: fmt(w.summary.reviews) },
  ];
  const cols = 3;
  const gap = story ? 18 : 14;
  const bw = (inner - gap * (cols - 1)) / cols;
  const bh = story ? 128 : 104;
  stats.forEach((s, i) => {
    const bx = left + (i % cols) * (bw + gap);
    const by = y + Math.floor(i / cols) * (bh + gap);
    box(ctx, bx, by, bw, bh, 14, p.box, p.border, 2);
    ctx.fillStyle = p.muted;
    ctx.font = `600 ${story ? 22 : 19}px ${SANS}`;
    ctx.fillText(s.label, bx + 20, by + (story ? 40 : 34));
    ctx.fillStyle = p.text;
    const vpx = fit(ctx, s.value, (px) => `800 ${px}px ${DISPLAY}`, story ? 50 : 42, bw - 40);
    ctx.font = `800 ${vpx}px ${DISPLAY}`;
    ctx.fillText(s.value, bx + 18, by + bh - (story ? 26 : 22));
  });
  y += 2 * bh + gap + (story ? 48 : 34);

  // Languages: GitHub-style bar + legend
  const langs = w.languages.top.slice(0, 5);
  if (langs.length) {
    ctx.fillStyle = p.text;
    ctx.font = `700 ${story ? 30 : 26}px ${SANS}`;
    ctx.fillText('Languages', left, y);
    y += story ? 22 : 18;
    const total = langs.reduce((s, l) => s + l.percent, 0) || 1;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left, y, inner, story ? 14 : 12, 7);
    ctx.clip();
    let x = left;
    langs.forEach((l, i) => {
      const width = (l.percent / total) * inner;
      ctx.fillStyle = l.color ?? p.muted;
      ctx.fillRect(x, y, i === langs.length - 1 ? left + inner - x : width - 3, story ? 14 : 12);
      x += width;
    });
    ctx.restore();
    y += story ? 52 : 44;
    let lx = left;
    let ly = y;
    ctx.font = `600 ${story ? 24 : 21}px ${SANS}`;
    langs.forEach((l) => {
      const pct = `${Math.round(l.percent)}%`;
      const nameW = ctx.measureText(l.name).width;
      ctx.font = `500 ${story ? 24 : 21}px ${SANS}`;
      const itemW = 24 + nameW + 8 + ctx.measureText(pct).width + 30;
      ctx.font = `600 ${story ? 24 : 21}px ${SANS}`;
      if (lx + itemW > left + inner) { lx = left; ly += story ? 40 : 34; }
      ctx.beginPath();
      ctx.arc(lx + 8, ly - 8, 8, 0, Math.PI * 2);
      ctx.fillStyle = l.color ?? p.muted;
      ctx.fill();
      ctx.fillStyle = p.text;
      ctx.fillText(l.name, lx + 24, ly);
      ctx.fillStyle = p.muted;
      ctx.font = `500 ${story ? 24 : 21}px ${SANS}`;
      ctx.fillText(pct, lx + 24 + nameW + 8, ly);
      ctx.font = `600 ${story ? 24 : 21}px ${SANS}`;
      lx += itemW;
    });
    y = ly + (story ? 46 : 34);
  }

  // Top repository as a pinned-repo box (story only, there's room)
  const repo = w.repositories.top[0];
  if (story && repo) {
    const rh = 150;
    box(ctx, left, y, inner, rh, 14, null, p.border, 2);
    repoIcon(ctx, left + 26, y + 30, 30, p.muted);
    ctx.fillStyle = p.link;
    const rpx = fit(ctx, repo.nameWithOwner, (px) => `700 ${px}px ${SANS}`, 32, inner - 240);
    ctx.font = `700 ${rpx}px ${SANS}`;
    ctx.fillText(repo.nameWithOwner, left + 74, y + 56);
    const badge = repo.isPrivate ? 'Private' : 'Public';
    ctx.font = `600 20px ${SANS}`;
    const bwid = ctx.measureText(badge).width + 26;
    box(ctx, left + inner - bwid - 24, y + 28, bwid, 34, 17, null, p.border, 2);
    ctx.fillStyle = p.muted;
    ctx.fillText(badge, left + inner - bwid - 11, y + 52);
    ctx.font = `500 24px ${SANS}`;
    let mx = left + 30;
    if (repo.language) {
      ctx.beginPath();
      ctx.arc(mx + 8, y + 108, 8, 0, Math.PI * 2);
      ctx.fillStyle = repo.languageColor ?? p.muted;
      ctx.fill();
      ctx.fillStyle = p.muted;
      ctx.fillText(repo.language, mx + 24, y + 116);
      mx += 24 + ctx.measureText(repo.language).width + 30;
    }
    ctx.fillStyle = p.muted;
    ctx.fillText(`${fmt(repo.commits)} commits · your top repo`, mx, y + 116);
    y += rh + 40;
  }

  // Archetype
  const arche = `${ARCHETYPE_EMOJI[w.persona.archetype.id] ?? '✨'} ${w.persona.archetype.title}`;
  ctx.fillStyle = p.text;
  const apx = fit(ctx, arche, (px) => `800 ${px}px ${DISPLAY}`, story ? 50 : 40, inner);
  ctx.font = `800 ${apx}px ${DISPLAY}`;
  ctx.fillText(arche, left, y + apx * 0.8);
  y += apx * 0.8 + (story ? 20 : 12);

  // Contribution graph at the bottom of the card
  const days = w.calendar.heatmap;
  if (days.length) {
    const offset = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
    const weeks = Math.ceil((days.length + offset) / 7);
    const cg = story ? 4 : 3;
    const cell = Math.floor((inner - cg * (weeks - 1)) / weeks);
    const gridW = weeks * cell + (weeks - 1) * cg;
    const gx = left + (inner - gridW) / 2;
    const legendH = story ? 44 : 36;
    const gridH = 7 * cell + 6 * cg;
    const gy = cy + ch - pad - legendH - gridH;
    // Month labels above the graph
    ctx.fillStyle = p.muted;
    ctx.font = `500 ${story ? 20 : 17}px ${SANS}`;
    let lastMonth = -1;
    days.forEach((d, i) => {
      const m = Number(d.date.slice(5, 7)) - 1;
      const col = Math.floor((i + offset) / 7);
      if (m !== lastMonth && Number(d.date.slice(8, 10)) <= 7 && col < weeks - 2) {
        ctx.fillText(MONTHS[m], gx + col * (cell + cg), gy - 12);
        lastMonth = m;
      }
    });
    const level = levels(days);
    days.forEach((d, i) => {
      const col = Math.floor((i + offset) / 7);
      const row = (i + offset) % 7;
      box(ctx, gx + col * (cell + cg), gy + row * (cell + cg), cell, cell, Math.max(2, cell / 5), p.graph[level(d.count)], null);
    });
    // Legend
    const ly = gy + gridH + (story ? 32 : 26);
    ctx.fillStyle = p.muted;
    ctx.font = `500 ${story ? 20 : 17}px ${SANS}`;
    const caption = `${fmt(w.calendar.totalContributions)} contributions in ${w.meta.year}`;
    ctx.fillText(caption, gx, ly);
    const sw = story ? 18 : 15;
    const legendRight = gx + gridW;
    const moreW = ctx.measureText('More').width;
    let lx = legendRight - moreW;
    ctx.fillText('More', lx, ly);
    lx -= 10 + 5 * (sw + 4);
    p.graph.forEach((c, i) => box(ctx, lx + i * (sw + 4), ly - sw + 2, sw, sw, 3, c, null));
    ctx.fillStyle = p.muted;
    ctx.fillText('Less', lx - 10 - ctx.measureText('Less').width, ly);
  }

  // Footer: the "advert"
  const fy = cy + ch + (story ? 110 : 76);
  ctx.fillStyle = p.text;
  ctx.font = `700 ${story ? 40 : 34}px ${SANS}`;
  const cta = 'Get your GitHub Wrapped →';
  ctx.fillText(cta, (W - ctx.measureText(cta).width) / 2, fy);
  const hpx = fit(ctx, siteHost, (px) => `700 ${px}px ${MONO}`, story ? 34 : 28, W - 200);
  ctx.font = `700 ${hpx}px ${MONO}`;
  const hw = ctx.measureText(siteHost).width;
  box(ctx, (W - hw) / 2 - 22, fy + 22, hw + 44, hpx + 30, 12, p.accent, null);
  ctx.fillStyle = p.page === '#f6f8fa' ? '#ffffff' : '#0d1117';
  ctx.fillText(siteHost, (W - hw) / 2, fy + 22 + hpx + 6);
  ctx.fillStyle = p.muted;
  ctx.font = `500 ${story ? 28 : 24}px ${SANS}`;
  const credit = 'built with ♥ in 🇮🇳 by sjbuilds.dev';
  ctx.fillText(credit, (W - ctx.measureText(credit).width) / 2, fy + hpx + (story ? 108 : 92));
}
