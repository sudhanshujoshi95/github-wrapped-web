import type { ShareFormat, ShareTheme } from '../api';
import { fmt, plural } from '../lib/format';
import { C } from '../slides/theme';
import type { Wrapped } from '../types';
import { drawGitHubCard, GITHUB_PALETTES, type GitHubThemeId } from './githubCard';

/**
 * Draws the shareable card straight onto a canvas (no DOM screenshotting), so the PNG is
 * pixel-perfect at Instagram sizes and looks the same on every device:
 *   story 1080×1920 (Instagram/WhatsApp Stories) · post 1080×1350 (feed, X, LinkedIn)
 * Every card carries the "get yours" link and the SjBuilds credit, so a shared card
 * advertises the site.
 */

export interface CardTheme {
  id: ShareTheme;
  name: string;
  style: 'github' | 'poster';
  page: string; // background around the card
  pageText: string; // text on the page (header + footer)
  card: string;
  cardText: string;
  shadow: string;
  big: string; // the big contributions number
}

const gh = (id: GitHubThemeId, name: string): CardTheme => {
  const p = GITHUB_PALETTES[id];
  return { id, name, style: 'github', page: p.page, pageText: p.text, card: p.graph[3], cardText: p.text, shadow: p.border, big: p.accent };
};

/** GitHub-style looks first (the default), then the poster looks. */
export const CARD_THEMES: CardTheme[] = [
  gh('github-dark', 'GitHub Dark'),
  gh('github-dimmed', 'GitHub Dimmed'),
  gh('github-light', 'GitHub Light'),
  gh('github-blue', 'GitHub Blue'),
  gh('github-halloween', 'GitHub Halloween'),
  { id: 'receipt', name: 'Violet', style: 'poster', page: C.violet, pageText: C.paper, card: '#fffdf8', cardText: C.ink, shadow: C.ink, big: C.violet },
  { id: 'midnight', name: 'Midnight', style: 'poster', page: C.ink, pageText: C.paper, card: '#2a1d4a', cardText: C.paper, shadow: C.sun, big: C.sun },
  { id: 'sunny', name: 'Sunny', style: 'poster', page: C.sun, pageText: C.ink, card: C.paper, cardText: C.ink, shadow: C.ink, big: C.coral },
  { id: 'coral', name: 'Coral', style: 'poster', page: C.coral, pageText: C.ink, card: C.paper, cardText: C.ink, shadow: C.ink, big: C.violet },
  { id: 'mint', name: 'Mint', style: 'poster', page: C.teal, pageText: C.ink, card: C.ink, cardText: C.paper, shadow: C.paper, big: C.sun },
];

export const CARD_SIZES: Record<ShareFormat, { w: number; h: number; label: string }> = {
  story: { w: 1080, h: 1920, label: 'Story 9:16' },
  post: { w: 1080, h: 1350, label: 'Post 4:5' },
};

const TILE_COLORS = [C.sun, C.coral, C.lavender, C.sky, C.tangerine, C.teal];
const DISPLAY = '"Bricolage Grotesque", "Arial Black", sans-serif';
const MONO = '"Space Mono", ui-monospace, monospace';
const BODY = '"DM Sans", system-ui, sans-serif';

const ARCHETYPE_EMOJI: Record<string, string> = {
  machine: '⚙️', collaborator: '🤝', reviewer: '🔍', builder: '🏗️', polyglot: '🌍',
  marathoner: '🏃', nightOwl: '🦉', openSource: '🪄', quiet: '🌙',
};

async function loadFonts() {
  if (!document.fonts) return;
  await Promise.all([
    document.fonts.load(`800 100px ${DISPLAY}`),
    document.fonts.load(`700 30px ${MONO}`),
    document.fonts.load(`500 40px ${BODY}`),
    document.fonts.load(`700 40px ${BODY}`),
  ]).catch(() => {});
}

/** GitHub avatars send CORS headers, so they can be drawn without tainting the canvas. */
function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Font size (px) at which `text` fits in `maxWidth`, starting from `size`. */
function fit(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, size: number, maxWidth: number, min = 18) {
  let px = size;
  ctx.font = font(px);
  while (px > min && ctx.measureText(text).width > maxWidth) {
    px -= 2;
    ctx.font = font(px);
  }
  return px;
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Sticker: filled, ink border, hard offset shadow. */
function sticker(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, border: string, shadow: string, offset = 14) {
  rounded(ctx, x + offset, y + offset, w, h, r);
  ctx.fillStyle = shadow;
  ctx.fill();
  rounded(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = border;
  ctx.stroke();
}

function tiles(w: Wrapped) {
  const hiddenPRs = !w.pullRequests?.opened && (w.privateWork?.share ?? 0) >= 0.5;
  const pct = (s: number) => `${s >= 1 ? 100 : Math.min(99, Math.round(s * 100))}%`;
  return [
    { label: 'LONGEST STREAK', value: `${w.calendar.longestStreak.length} ${plural(w.calendar.longestStreak.length, 'day')}` },
    { label: 'ACTIVE DAYS', value: fmt(w.calendar.activeDays) },
    { label: 'TOP LANGUAGE', value: w.languages.favourite?.name ?? '—' },
    { label: 'PEAK HOUR', value: w.commitClock?.peakHour.label ?? '—' },
    hiddenPRs
      ? { label: 'PRIVATE WORK', value: pct(w.privateWork.share) }
      : { label: 'PRS MERGED', value: fmt(w.pullRequests?.merged ?? 0) },
    { label: 'BEST MONTH', value: w.calendar.busiestMonth?.name ?? '—' },
  ];
}

export async function renderShareCard(w: Wrapped, themeId: ShareTheme, format: ShareFormat, siteHost: string): Promise<Blob> {
  const theme = CARD_THEMES.find((t) => t.id === themeId) ?? CARD_THEMES[0];
  const { w: W, h: H } = CARD_SIZES[format];
  const story = format === 'story';
  await loadFonts();
  const avatar = await loadImage(`${w.profile.avatarUrl}${w.profile.avatarUrl.includes('?') ? '&' : '?'}s=256`);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.textBaseline = 'alphabetic';

  if (theme.style === 'github') {
    drawGitHubCard(ctx, { w, palette: GITHUB_PALETTES[theme.id as GitHubThemeId], story, W, H, avatar, siteHost });
    return toPng(canvas);
  }

  // Page + a little confetti in the corners
  ctx.fillStyle = theme.page;
  ctx.fillRect(0, 0, W, H);
  const cardTop = story ? 210 : 130;
  const dots = [[70, cardTop / 2, C.sun], [1010, cardTop / 2 + 20, C.coral], [120, H - 46, C.lavender], [960, H - 52, C.sky], [960, 40, C.teal]] as const;
  for (const [x, y, color] of dots) {
    if (color === theme.page) continue;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = C.ink;
    ctx.stroke();
  }

  // Header
  ctx.fillStyle = theme.pageText;
  ctx.font = `700 34px ${MONO}`;
  const header = `✦ GITHUB WRAPPED · ${w.meta.year}`;
  ctx.fillText(header, (W - ctx.measureText(header).width) / 2, story ? 150 : 84);

  // Card
  const cx = 70;
  const cy = cardTop;
  const cw = W - 140;
  const ch = story ? 1380 : 960;
  sticker(ctx, cx, cy, cw, ch, 40, theme.card, C.ink, theme.shadow);
  const pad = 60;
  const left = cx + pad;
  const inner = cw - pad * 2;

  // Avatar + name
  const av = story ? 150 : 120;
  const ay = cy + pad;
  ctx.save();
  ctx.beginPath();
  ctx.arc(left + av / 2, ay + av / 2, av / 2, 0, Math.PI * 2);
  ctx.closePath();
  if (avatar) {
    ctx.clip();
    ctx.drawImage(avatar, left, ay, av, av);
  } else {
    ctx.fillStyle = C.lavender;
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(left + av / 2, ay + av / 2, av / 2, 0, Math.PI * 2);
  ctx.lineWidth = 6;
  ctx.strokeStyle = C.ink;
  ctx.stroke();

  const nameX = left + av + 36;
  const name = w.profile.name || w.profile.login;
  ctx.fillStyle = theme.cardText;
  const namePx = fit(ctx, name, (px) => `800 ${px}px ${DISPLAY}`, story ? 66 : 56, inner - av - 36);
  ctx.font = `800 ${namePx}px ${DISPLAY}`;
  ctx.fillText(name, nameX, ay + av / 2 + (story ? 4 : 0));
  ctx.font = `700 ${story ? 28 : 24}px ${MONO}`;
  ctx.globalAlpha = 0.75;
  ctx.fillText(`@${w.profile.login}`.toUpperCase(), nameX, ay + av / 2 + (story ? 50 : 42));
  ctx.globalAlpha = 1;
  if ((w.privateWork?.contributions ?? 0) > 0) {
    const label = '🔒 INCL. PRIVATE';
    ctx.font = `700 22px ${MONO}`;
    const pw = ctx.measureText(label).width + 32;
    const px = nameX;
    const py = ay + av / 2 + (story ? 70 : 58);
    rounded(ctx, px, py, pw, 40, 20);
    ctx.fillStyle = C.sun;
    ctx.fill();
    ctx.fillStyle = C.ink;
    ctx.fillText(label, px + 16, py + 28);
  }

  // Big number
  let y = ay + av + (story ? 210 : 165);
  const total = fmt(w.calendar.totalContributions);
  ctx.fillStyle = theme.big;
  const bigPx = fit(ctx, total, (px) => `800 ${px}px ${DISPLAY}`, story ? 230 : 180, inner);
  ctx.font = `800 ${bigPx}px ${DISPLAY}`;
  ctx.fillText(total, left - 6, y);
  y += story ? 64 : 54;
  ctx.fillStyle = theme.cardText;
  ctx.font = `700 ${story ? 44 : 38}px ${BODY}`;
  ctx.fillText(`contributions in ${fmt(w.calendar.activeDays)} active days`, left, y);

  // Stat tiles
  const cols = story ? 2 : 3;
  const gap = 24;
  const tw = (inner - gap * (cols - 1)) / cols;
  const th = story ? 160 : 140;
  y += story ? 50 : 40;
  tiles(w).forEach((t, i) => {
    const tx = left + (i % cols) * (tw + gap);
    const ty = y + Math.floor(i / cols) * (th + gap);
    rounded(ctx, tx, ty, tw, th, 24);
    ctx.fillStyle = TILE_COLORS[i % TILE_COLORS.length];
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = C.ink;
    ctx.stroke();
    ctx.fillStyle = C.ink;
    ctx.font = `700 22px ${MONO}`;
    ctx.fillText(t.label, tx + 22, ty + 44);
    const vpx = fit(ctx, t.value, (px) => `800 ${px}px ${DISPLAY}`, story ? 62 : 52, tw - 44);
    ctx.font = `800 ${vpx}px ${DISPLAY}`;
    ctx.fillText(t.value, tx + 20, ty + th - 30);
  });
  y += Math.ceil(6 / cols) * (th + gap) + (story ? 20 : 10);

  // Archetype
  const arche = `${ARCHETYPE_EMOJI[w.persona.archetype.id] ?? '✨'}  ${w.persona.archetype.title}`;
  ctx.fillStyle = theme.cardText;
  ctx.font = `700 22px ${MONO}`;
  ctx.globalAlpha = 0.7;
  ctx.fillText('DEVELOPER ARCHETYPE', left, y + 26);
  ctx.globalAlpha = 1;
  const apx = fit(ctx, arche, (px) => `800 ${px}px ${DISPLAY}`, story ? 64 : 52, inner);
  ctx.font = `800 ${apx}px ${DISPLAY}`;
  ctx.fillText(arche, left, y + 26 + apx + 6);
  y += 26 + apx + (story ? 50 : 34);

  // Activity barcode (one bar per week)
  const weeks: number[] = [];
  w.calendar.heatmap.forEach((d, i) => { weeks[Math.floor(i / 7)] = (weeks[Math.floor(i / 7)] ?? 0) + d.count; });
  const maxWeek = Math.max(1, ...weeks);
  const barArea = cy + ch - pad - y;
  if (barArea > 40 && weeks.length) {
    const bw = inner / weeks.length;
    weeks.forEach((n, i) => {
      const bh = Math.max(6, (n / maxWeek) * barArea);
      ctx.fillStyle = theme.cardText;
      ctx.globalAlpha = n ? 1 : 0.25;
      ctx.fillRect(left + i * bw + 1, cy + ch - pad - bh, Math.max(2, bw - 3), bh);
    });
    ctx.globalAlpha = 1;
  }

  // Footer: the "advert"
  const fy = cy + ch + (story ? 120 : 78);
  ctx.fillStyle = theme.pageText;
  ctx.font = `700 ${story ? 42 : 36}px ${BODY}`;
  const cta = 'Get your GitHub Wrapped →';
  ctx.fillText(cta, (W - ctx.measureText(cta).width) / 2, fy);
  const hostPx = fit(ctx, siteHost, (px) => `700 ${px}px ${MONO}`, story ? 38 : 32, W - 160);
  ctx.font = `700 ${hostPx}px ${MONO}`;
  const hw = ctx.measureText(siteHost).width;
  rounded(ctx, (W - hw) / 2 - 24, fy + 26, hw + 48, hostPx + 34, 16);
  ctx.fillStyle = C.sun;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = C.ink;
  ctx.stroke();
  ctx.fillStyle = C.ink;
  ctx.fillText(siteHost, (W - hw) / 2, fy + 26 + hostPx + 8);
  ctx.fillStyle = theme.pageText;
  ctx.font = `500 ${story ? 30 : 26}px ${BODY}`;
  const credit = 'built with ♥ in 🇮🇳 by sjbuilds.dev';
  ctx.globalAlpha = 0.85;
  ctx.fillText(credit, (W - ctx.measureText(credit).width) / 2, fy + hostPx + (story ? 120 : 96));
  ctx.globalAlpha = 1;

  return toPng(canvas);
}

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not create the image'))), 'image/png');
  });
}
