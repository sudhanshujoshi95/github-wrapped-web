import { useEffect, useState } from 'react';
import type { ShareFormat, ShareTheme } from '../api';
import type { Wrapped } from '../types';
import { renderShareCard } from './card';

/**
 * The public address printed on cards and used in shared links: always the public site, even
 * when the card is made on localhost or a preview deployment.
 */
export const PUBLIC_ORIGIN = (import.meta.env.VITE_PUBLIC_URL as string | undefined)?.replace(/\/$/, '') || 'https://github-wrapped-web-sandy.vercel.app';
export const PUBLIC_HOST = PUBLIC_ORIGIN.replace(/^https?:\/\//, '');

export interface CardImage { key: string; blob: Blob; url: string }

/** Renders the share card for a look and keeps the PNG + an object URL for previewing it. */
export function useCardImage(w: Wrapped, theme: ShareTheme, format: ShareFormat) {
  const key = `${theme}-${format}`;
  const [image, setImage] = useState<CardImage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    renderShareCard(w, theme, format, PUBLIC_HOST)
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
  }, [w, theme, format, key]);

  return { image: image?.key === key ? image : null, error };
}

export const shareUrlFor = (w: Wrapped) => `${PUBLIC_ORIGIN}/?u=${encodeURIComponent(w.profile.login)}&year=${w.meta.year}`;
/** Opens straight on the person's share card instead of playing the whole story. */
export const cardUrlFor = (w: Wrapped) => `${shareUrlFor(w)}&s=card`;
export const shareTextFor = (w: Wrapped) =>
  `My ${w.meta.year} on GitHub: ${w.calendar.totalContributions.toLocaleString('en-US')} contributions, a ${w.calendar.longestStreak.length}-day streak, and I'm ${w.persona.archetype.title}. Get yours:`;
export const fileNameFor = (w: Wrapped, format: ShareFormat) => `github-wrapped-${w.profile.login}-${w.meta.year}-${format}.png`;
