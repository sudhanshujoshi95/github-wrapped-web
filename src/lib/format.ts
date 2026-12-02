export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const nf = new Intl.NumberFormat('en-US');
export const fmt = (n: number) => nf.format(n);

export const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

/** Deterministic pseudo-random in [0, 1) — stable across renders, unlike Math.random(). */
export const noise = (i: number, salt = 0) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Font size that keeps a single word on one line inside a `.slide` (a CSS size container):
 * as large as `maxPx`, shrinking with the text length so "TypeScript" never splits mid-word.
 */
export const fitFont = (text: string, maxPx: number, charWidth = 0.8) =>
  `min(${maxPx}px, calc(100cqw / ${Math.max(1, text.length * charWidth * FONT_WIDTH).toFixed(2)}))`;

/** Average glyph width of the display face relative to the widths used at call sites. */
const FONT_WIDTH = 0.74;
