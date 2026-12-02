import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { music, TRACK_LIST } from '../lib/music';

// Earlier versions remembered "music off" per browser; music now always starts, so clear it.
try { localStorage.removeItem('gw_music_muted'); } catch { /* storage unavailable */ }

/** Animated equaliser bars while music plays. */
function Bars({ playing }: { playing: boolean }) {
  return (
    <span aria-hidden style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 2, height: 12 }}>
      {[0, 1, 2].map((i) => (
        <motion.i
          key={i}
          style={{ width: 3, background: 'currentColor', borderRadius: 1, display: 'block' }}
          animate={playing ? { height: [4, 12, 6, 10, 4] } : { height: 4 }}
          transition={playing ? { duration: 0.9 + i * 0.15, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
        />
      ))}
    </span>
  );
}

/**
 * Tap to cycle through the tracks, then off (for this story only).
 * `autoPlay` starts a track as soon as the story opens.
 * If the browser is still holding audio back, the pill says "Tap for sound" and the first tap
 * anywhere starts it.
 */
export function MusicToggle({ autoPlay }: { autoPlay?: string }) {
  const [index, setIndex] = useState(() => {
    if (!autoPlay) return -1;
    return Math.max(0, TRACK_LIST.findIndex((t) => t.id === autoPlay));
  });
  const audioState = useSyncExternalStore((cb) => music.subscribe(cb), () => music.state());
  const track = index >= 0 ? TRACK_LIST[index] : null;
  const waiting = Boolean(track) && audioState !== 'running';

  // Start the autoplay track once, when the story opens.
  useEffect(() => {
    if (index >= 0) music.play(TRACK_LIST[index].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onVisibility = () => music.setSuspended(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      music.stop();
    };
  }, []);

  const cycle = () => {
    if (waiting) return; // this tap is the one that unlocks audio; keep the current track
    const next = index + 1 >= TRACK_LIST.length ? -1 : index + 1;
    setIndex(next);
    if (next === -1) music.stop();
    else music.play(TRACK_LIST[next].id);
  };

  const label = !track ? 'Music off' : waiting ? 'Tap for sound' : track.name;
  return (
    <motion.button
      className="chip-btn mono"
      onClick={cycle}
      aria-label={!track ? 'Music off. Tap to play.' : waiting ? 'Tap to start the music.' : `Music: ${track.name}. Tap for the next track.`}
      style={{ fontSize: 11, gap: 7, minWidth: 92 }}
      animate={waiting ? { scale: [1, 1.08, 1] } : { scale: 1 }}
      transition={waiting ? { duration: 1.1, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
    >
      <Bars playing={Boolean(track) && !waiting} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}>
          {label}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
