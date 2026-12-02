import type { ReactNode } from 'react';
import { fmt } from '../lib/format';
import type { Wrapped } from '../types';
import {
  Archetype, Badges, BigNumber, BusiestDay, CommitClock, Intro, PeakSeason, PrivateWork, PullRequests, Rows, Streak, Summary, TopLanguage, TopRepo,
} from './slides';
import * as Q from './quips';
import { THEMES, type Theme } from './theme';

export interface StoryPage {
  key: string;
  theme: Theme;
  /** ms before auto-advancing; null = stays until the viewer moves on */
  duration: number | null;
  render: () => ReactNode;
}

/**
 * Turns the API's slide list into story pages. The API decides which cards exist (it drops
 * cards without data); this decides how each one looks.
 */
export function buildStory(w: Wrapped, handlers: { onReplay: () => void; onNew: () => void }): StoryPage[] {
  const pages: StoryPage[] = [];
  // Numbers build up slowly (~3s) and the joke lands after them, so slides stay up a bit longer.
  const add = (key: string, render: (th: Theme) => ReactNode, duration = 9500) => {
    const theme = THEMES[key] ?? THEMES.default;
    pages.push({ key, theme, duration, render: () => render(theme) });
  };

  for (const card of w.slides) {
    switch (card.id) {
      case 'intro': add(card.id, () => <Intro w={w} />, 10000); break;
      case 'private-work': add(card.id, (th) => <PrivateWork w={w} card={card} th={th} />); break;
      case 'busiest-day': if (w.calendar.busiestDay) add(card.id, () => <BusiestDay w={w} />); break;
      case 'longest-streak': add(card.id, () => <Streak w={w} />, 10000); break;
      case 'busiest-month': if (w.calendar.busiestMonth) add(card.id, () => <PeakSeason w={w} />); break;
      case 'top-language': if (w.languages.favourite) add(card.id, () => <TopLanguage w={w} />); break;
      case 'top-repository': if (w.repositories.top[0]) add(card.id, () => <TopRepo w={w} />); break;
      case 'commit-clock': if (w.commitClock) add(card.id, (th) => <CommitClock w={w} th={th} />, 10500); break;
      case 'pull-requests': if (w.pullRequests) add(card.id, () => <PullRequests w={w} />, 10500); break;
      case 'reviews':
        add(card.id, () => (
          <BigNumber card={card} quip={Q.reviewsQuip(w.reviews.total)}>
            <Rows rows={w.reviews.topRepositories.map((r) => ({ key: r.nameWithOwner, name: r.nameWithOwner, meta: `${r.count}` }))} />
          </BigNumber>
        ));
        break;
      case 'new-repositories':
        add(card.id, () => (
          <BigNumber card={card} quip={Q.newReposQuip(w.repositories.created.count)}>
            <Rows rows={w.repositories.created.list.slice(0, 4).map((r) => ({ key: r.nameWithOwner, name: r.name, meta: r.language ?? undefined }))} />
          </BigNumber>
        ));
        break;
      case 'stars-given':
        add(card.id, () => (
          <BigNumber card={card} quip={Q.starsQuip(w.stars?.given ?? 0)}>
            <Rows rows={(w.stars?.recent ?? []).slice(0, 4).map((r) => ({ key: r.nameWithOwner, name: r.nameWithOwner, meta: `★ ${fmt(r.stars)}` }))} />
          </BigNumber>
        ));
        break;
      case 'archetype': add(card.id, (th) => <Archetype w={w} th={th} />, 11000); break;
      case 'badges': add(card.id, () => <Badges w={w} />); break;
      default: add(card.id, () => <BigNumber card={card} />);
    }
  }

  pages.push({
    key: 'summary',
    theme: THEMES.summary,
    duration: null,
    render: () => <Summary w={w} onReplay={handlers.onReplay} onNew={handlers.onNew} />,
  });
  return pages;
}
