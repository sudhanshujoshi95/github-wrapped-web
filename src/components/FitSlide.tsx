import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** Never shrink below this; past it, text gets too small to read. */
const MIN_SCALE = 0.62;

/**
 * Keeps a slide's content on screen. On short phones (or with browser toolbars eating the
 * height), a slide's natural content can be taller than the space available, and the bottom
 * gets cut off. This measures the content's natural height and, only when it doesn't fit,
 * scales the whole slide down uniformly, so nothing is hidden and the layout stays intact.
 */
export function FitSlide({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    let timer: number | undefined;

    const measure = () => {
      const saved = i.getAttribute('style');
      const available = o.clientHeight;
      // Natural height = content with the flexible spacers collapsed (height: auto). Scaling
      // down widens the content (so it still spans the slide), and some things grow taller
      // when wider (the heatmap keeps its aspect ratio, text re-wraps), so re-measure at the
      // new width a few times until the scale settles.
      let next = 1;
      for (let pass = 0; pass < 4; pass += 1) {
        i.style.transform = 'none';
        i.style.width = `${100 / next}%`;
        i.style.height = 'auto';
        const natural = i.scrollHeight;
        const fitted = natural > available + 1 ? Math.max(MIN_SCALE, (available / natural) * next) : next;
        if (Math.abs(fitted - next) < 0.003 || (pass === 0 && fitted === 1)) {
          next = fitted;
          break;
        }
        next = fitted;
      }
      if (saved === null) i.removeAttribute('style'); else i.setAttribute('style', saved);
      setScale((s) => (Math.abs(s - next) > 0.004 ? next : s));
    };
    // Content changes (archetype reveal, late-loading images) can change the height; debounce
    // so count-up animations rewriting numbers every frame don't trigger constant re-measuring.
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 120);
    };

    measure();
    const ro = new ResizeObserver(schedule);
    ro.observe(o);
    const mo = new MutationObserver(schedule);
    // `open` catches expandable sections (e.g. the receipt's notes); FitSlide's own style
    // changes are deliberately not observed.
    mo.observe(i, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
    const late = [600, 1800, 3500].map((t) => window.setTimeout(measure, t));
    return () => {
      ro.disconnect();
      mo.disconnect();
      window.clearTimeout(timer);
      late.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <div ref={outer} className="fit-outer">
      <div
        ref={inner}
        className="fit-inner"
        style={scale < 1 ? { transform: `scale(${scale})`, width: `${100 / scale}%`, height: `${100 / scale}%` } : undefined}
      >
        {children}
      </div>
    </div>
  );
}
