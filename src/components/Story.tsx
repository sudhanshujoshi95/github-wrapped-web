import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildStory } from '../slides/story';
import type { Wrapped } from '../types';
import { Shapes } from '../slides/viz';
import { FitSlide } from './FitSlide';
import { MusicToggle } from './MusicToggle';
import { CloseIcon, PauseIcon, PlayIcon } from './icons';

const HOLD_MS = 220;

/** ?s=3 opens the story at slide 3 (1-based), so a link can point at one slide. */
/** ?s=3 opens at slide 3 (1-based); ?s=card opens straight on the share card (the last slide). */
function startSlide(count: number) {
  const s = new URLSearchParams(window.location.search).get('s');
  if (s === 'card') return count - 1;
  const n = Number(s);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, count) - 1 : 0;
}

/**
 * Instagram/Spotify-style story player.
 * Tap right = next, tap left = back, press and hold = pause, ←/→/space/esc on keyboard.
 */
export function Story({ wrapped, onExit }: { wrapped: Wrapped; onExit: () => void }) {
  const [paused, setPaused] = useState(false);
  const [run, setRun] = useState(0); // bumps on replay so every slide re-animates
  const holdTimer = useRef<number | undefined>(undefined);
  const held = useRef(false);

  const pages = useMemo(
    () => buildStory(wrapped, { onReplay: () => { setIndex(0); setRun((r) => r + 1); setPaused(false); }, onNew: onExit }),
    [wrapped, onExit],
  );
  const [index, setIndex] = useState(() => startSlide(pages.length));
  const page = pages[index];

  const next = useCallback(() => setIndex((i) => Math.min(i + 1, pages.length - 1)), [pages.length]);
  const prev = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        // Don't leave a focus ring on whatever button was clicked last.
        if (document.activeElement instanceof HTMLElement && document.activeElement.closest('.story')) document.activeElement.blur();
      }
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === 'Escape') onExit();
      else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    const onVisibility = () => { if (document.hidden) setPaused(true); };
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [next, prev, onExit]);

  const startHold = () => {
    held.current = false;
    holdTimer.current = window.setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, HOLD_MS);
  };
  const endHold = () => {
    window.clearTimeout(holdTimer.current);
    if (held.current) setPaused(false);
  };
  const tap = (fn: () => void) => () => {
    if (held.current) { held.current = false; return; }
    fn();
  };

  return (
    <div className="story-page">
      <motion.div
        className={`story ${paused ? 'paused' : ''}`}
        aria-roledescription="story"
        aria-label={`${wrapped.meta.year} GitHub Wrapped for ${wrapped.profile.login}`}
        initial={false}
        animate={{ backgroundColor: page.theme.bg, color: page.theme.fg }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      >
        <AnimatePresence>
          <motion.div key={`${run}-${page.key}-shapes`} className="story-bg" exit={{ opacity: 0, transition: { duration: 0.2 } }}>
            <Shapes shapes={page.theme.shapes} />
          </motion.div>
        </AnimatePresence>

        <div className="progress" aria-hidden>
          {pages.map((p, i) => {
            const state = i < index || (i === index && p.duration === null) ? 'done' : i === index ? 'active' : '';
            return (
              <div key={p.key} className={state}>
                <span
                  key={state === 'active' ? `${run}-${index}` : undefined}
                  style={{ ['--dur' as string]: `${p.duration ?? 0}ms` }}
                  onAnimationEnd={state === 'active' ? next : undefined}
                />
              </div>
            );
          })}
        </div>

        <div className="story-top">
          <span className="tag mono">✦ GitHub Wrapped</span>
          <span className="spacer" />
          {/* Every story opens with the Techno track. */}
          <MusicToggle autoPlay="techno" />
          {page.duration !== null && (
            <button className="chip-btn mono" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Play' : 'Pause'}>
              {paused ? <PlayIcon /> : <PauseIcon />}
            </button>
          )}
          <button className="chip-btn mono" onClick={onExit} aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <div className="tap-zones" onPointerDown={startHold} onPointerUp={endHold} onPointerLeave={endHold} onPointerCancel={endHold}>
          {/* Invisible full-height tap areas: never take keyboard focus (←/→ work page-wide),
              so no focus ring appears around them. */}
          <button aria-label="Previous slide" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={tap(prev)} />
          <button aria-label="Next slide" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={tap(next)} />
        </div>

        <AnimatePresence mode="wait">
          <motion.section
            key={`${run}-${page.key}`}
            className="slide"
            aria-live="polite"
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            <FitSlide>{page.render()}</FitSlide>
          </motion.section>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
