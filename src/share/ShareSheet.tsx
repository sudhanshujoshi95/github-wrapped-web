import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { track, type ShareChannel, type ShareFormat, type ShareTheme } from '../api';
import { fmt } from '../lib/format';
import type { Wrapped } from '../types';
import { CARD_SIZES, CARD_THEMES, renderShareCard } from './card';

/**
 * Pick a look, preview the exact image, then share it.
 * "Share image" uses the phone's own share sheet with the PNG attached, which is how a web
 * page reaches Instagram Stories, WhatsApp Status, Snapchat and the rest (web pages can't
 * post to Instagram directly). Desktop gets download + link sharing.
 */
/**
 * The address printed on cards and used in shared links: always the public site, even when
 * the card is made on localhost or a preview deployment.
 */
const PUBLIC_ORIGIN = (import.meta.env.VITE_PUBLIC_URL as string | undefined)?.replace(/\/$/, '') || 'https://github-wrapped-web-sandy.vercel.app';

export function ShareSheet({ w, onClose }: { w: Wrapped; onClose: () => void }) {
  const [theme, setTheme] = useState<ShareTheme>('receipt');
  const [format, setFormat] = useState<ShareFormat>('story');
  const [image, setImage] = useState<{ key: string; blob: Blob; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const key = `${theme}-${format}`;
  const ready = image?.key === key ? image : null;

  const site = PUBLIC_ORIGIN.replace(/^https?:\/\//, '');
  const shareUrl = `${PUBLIC_ORIGIN}/?u=${encodeURIComponent(w.profile.login)}&year=${w.meta.year}`;
  const shareText = `My ${w.meta.year} on GitHub: ${fmt(w.calendar.totalContributions)} contributions, a ${w.calendar.longestStreak.length}-day streak, and I'm ${w.persona.archetype.title}. Get yours:`;
  const fileName = `github-wrapped-${w.profile.login}-${w.meta.year}-${format}.png`;
  const canShareFiles = useMemo(() => {
    try {
      const probe = new File([new Blob()], 'x.png', { type: 'image/png' });
      return Boolean(navigator.canShare?.({ files: [probe] }));
    } catch {
      return false;
    }
  }, []);

  // Render the card whenever the look changes.
  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    renderShareCard(w, theme, format, site)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setError(null);
        setImage({ key, blob, url });
      })
      .catch(() => { if (!cancelled) setError('Could not create the image. Try another look.'); });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [w, theme, format, site, key]);

  // While open, keys belong to the sheet: Esc closes it, arrows don't move the story.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['Escape', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.stopImmediatePropagation();
        if (e.key === 'Escape') onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };
  const report = (channel: ShareChannel) => track({ type: 'share', login: w.profile.login, channel, theme, format });

  const shareImage = async () => {
    if (!ready) return;
    try {
      await navigator.share({ files: [new File([ready.blob], fileName, { type: 'image/png' })], title: 'My GitHub Wrapped', text: `${shareText} ${shareUrl}` });
      report('system');
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') flash('Sharing failed. Try Download instead.');
    }
  };
  const download = () => {
    if (!ready) return;
    const a = document.createElement('a');
    a.href = ready.url;
    a.download = fileName;
    a.click();
    report('download');
    flash('Saved! Post it from your gallery.');
  };
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      report('copy');
      flash('Link copied');
    } catch {
      flash(shareUrl);
    }
  };
  const open = (channel: ShareChannel, url: string) => {
    report(channel);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return createPortal(
    <motion.div className="share-overlay" role="dialog" aria-modal="true" aria-label="Share your Wrapped" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="share-sheet" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }} onClick={(e) => e.stopPropagation()}>
        <div className="share-head">
          <div>
            <div className="mono">✦ Share your Wrapped</div>
            <div className="display share-title">Pick a look.</div>
          </div>
          <button className="chip-btn mono" onClick={onClose} aria-label="Close share options">✕</button>
        </div>

        <div className="share-body">
          <div className={`share-preview ${format}`}>
            {ready ? <img src={ready.url} alt={`Your GitHub Wrapped card, ${format} format`} /> : <div className="share-loading mono">{error ?? 'Printing…'}</div>}
          </div>

          <div className="share-controls">
            <div className="mono share-label">Theme</div>
            <div className="swatches" role="radiogroup" aria-label="Card theme">
              {CARD_THEMES.map((t) => (
                <button
                  key={t.id}
                  role="radio"
                  aria-checked={theme === t.id}
                  aria-label={t.name}
                  title={t.name}
                  className={`swatch ${theme === t.id ? 'on' : ''}`}
                  style={{ background: `linear-gradient(135deg, ${t.page} 0 55%, ${t.card} 55% 100%)` }}
                  onClick={() => setTheme(t.id)}
                />
              ))}
            </div>

            <div className="mono share-label">Size</div>
            <div className="segmented" role="radiogroup" aria-label="Image size">
              {(Object.keys(CARD_SIZES) as ShareFormat[]).map((f) => (
                <button key={f} role="radio" aria-checked={format === f} className={format === f ? 'on' : ''} onClick={() => setFormat(f)}>
                  {CARD_SIZES[f].label}
                </button>
              ))}
            </div>

            <div className="share-actions">
              {canShareFiles && (
                <button className="btn sun" onClick={shareImage} disabled={!ready}>Share image</button>
              )}
              <button className={`btn ${canShareFiles ? 'light' : 'sun'}`} onClick={download} disabled={!ready}>Download PNG</button>
              <div className="share-row">
                <button className="btn ghost" onClick={copyLink}>Copy link</button>
                <button className="btn ghost" onClick={() => open('x', `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`)}>X</button>
                <button className="btn ghost" onClick={() => open('whatsapp', `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`)}>WhatsApp</button>
                <button className="btn ghost" onClick={() => open('linkedin', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`)}>LinkedIn</button>
              </div>
              <p className="share-hint">
                {canShareFiles
                  ? <>For Instagram: <b>Share image → Instagram → Story</b>.</>
                  : <>For Instagram: download the image, then add it to your Story from your phone.</>}
              </p>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {toast && (
            <motion.div className="share-toast mono" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{toast}</motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>,
    document.body,
  );
}
