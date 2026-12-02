/** Brand palette: warm cream paper, plum ink, and a set of loud-but-friendly poster colours. */
export const C = {
  paper: '#fff6e9',
  ink: '#1b1030',
  sun: '#ffd84d',
  teal: '#19c3a6',
  coral: '#ff6f61',
  lavender: '#b9a6ff',
  violet: '#6d3bff',
  tangerine: '#ff8a3d',
  sky: '#8fd3ff',
} as const;

/** Series colours (languages, badges, confetti) in a fixed order. */
export const POSTER = [C.sun, C.coral, C.lavender, C.tangerine, C.violet, C.teal, C.sky, C.paper];

export type ShapeKind = 'burst' | 'circle' | 'pill' | 'square' | 'squiggle';

export interface ShapeSpec {
  kind: ShapeKind;
  color: string;
  size: number;
  /** CSS offsets, e.g. { right: -40, top: '45%' } */
  pos: Partial<Record<'top' | 'right' | 'bottom' | 'left', number | string>>;
  rotate: number;
}

export interface Theme {
  bg: string;
  fg: string;
  /** highlight colour that reads on `bg` */
  accent: string;
  shapes: ShapeSpec[];
}

const t = (bg: string, fg: string, accent: string, shapes: ShapeSpec[] = []): Theme => ({ bg, fg, accent, shapes });
const s = (kind: ShapeKind, color: string, size: number, pos: ShapeSpec['pos'], rotate = 0): ShapeSpec => ({ kind, color, size, pos, rotate });

/** One flat colour per slide; shapes sit in the quiet middle band so they never cover text. */
export const THEMES: Record<string, Theme> = {
  intro: t(C.sun, C.ink, C.violet, [s('burst', C.coral, 140, { right: -74, bottom: -78 }, 10)]),
  'private-work': t(C.ink, C.paper, C.sun, [s('circle', C.violet, 130, { right: -60, top: '50%' })]),
  'busiest-day': t(C.teal, C.ink, C.sun, [s('burst', C.sun, 120, { right: -48, top: '48%' }, -8)]),
  'longest-streak': t(C.coral, C.ink, C.sun, [s('squiggle', C.ink, 150, { right: -30, top: '50%' }, -12)]),
  'busiest-month': t(C.lavender, C.ink, C.sun, [s('pill', C.tangerine, 130, { right: -70, top: '40%' }, -20)]),
  'top-language': t(C.paper, C.ink, C.violet, [s('circle', C.sun, 120, { right: -56, top: '40%' })]),
  'top-repository': t(C.violet, C.paper, C.sun, [s('burst', C.coral, 120, { right: -52, top: '37%' }, 12)]),
  'commit-clock': t(C.ink, C.paper, C.sun, []),
  'pull-requests': t(C.tangerine, C.ink, C.sun, [s('square', C.lavender, 100, { right: -50, top: '27%' }, -14)]),
  reviews: t(C.sky, C.ink, C.sun, [s('burst', C.violet, 120, { right: -50, top: '46%' }, 6)]),
  'new-repositories': t(C.sun, C.ink, C.violet, [s('pill', C.teal, 140, { right: -76, top: '47%' }, 24)]),
  'stars-given': t(C.lavender, C.ink, C.sun, [s('burst', C.sun, 130, { right: -54, top: '46%' }, -10)]),
  archetype: t(C.violet, C.paper, C.sun, []),
  badges: t(C.paper, C.ink, C.sun, [s('squiggle', C.coral, 140, { left: -36, bottom: 24 }, 8)]),
  // GitHub dark, to match the default share card.
  summary: t('#010409', '#f0f6fc', C.sun, []),
  default: t(C.paper, C.ink, C.sun, []),
};
