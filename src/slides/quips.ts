import { fmt, plural } from '../lib/format';
import type { Wrapped } from '../types';

/**
 * The jokes. Each quip reacts to the actual number (a 3-day streak and a 90-day streak deserve
 * different roasts), and when there are several lines for the same tier, the choice is stable
 * per user so a replay tells the same story.
 */

const hash = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
const pick = (w: Wrapped, key: string, options: string[]) => options[hash(w.profile.login + key) % options.length];

export const introLine = (w: Wrapped) => pick(w, 'intro', [
  'Grab a coffee. We counted everything.',
  'Your year, minus the merge conflicts.',
  'Sit back. This one has plot twists.',
]);

export const privateQuip = (w: Wrapped) => (w.privateWork.reason === 'reconstructed'
  ? 'GitHub hid them. We went and found them anyway. You’re welcome.'
  : w.privateWork.share >= 0.9
  ? 'We legally can’t tell you what you built. Very mysterious. Very cool.'
  : 'Some of your best work is classified. We respect that.');

export function busiestDayQuip(w: Wrapped) {
  const n = w.calendar.busiestDay?.count ?? 0;
  if (n >= 50) return pick(w, 'day', ['Did you even blink?', 'Your keyboard still hasn’t recovered.', 'Somebody had a deadline.']);
  if (n >= 20) return pick(w, 'day', ['Main character energy.', 'That day you were unstoppable.']);
  return pick(w, 'day', ['A modest little spike. Cute.', 'Small but mighty.']);
}

export function streakQuip(w: Wrapped) {
  const n = w.calendar.longestStreak.length;
  if (n >= 60) return 'Your keyboard has filed for overtime.';
  if (n >= 30) return 'A whole month without skipping. Who hurt you?';
  if (n >= 10) return pick(w, 'streak', ['Touch grass? Never heard of it.', 'Consistency is your love language.']);
  if (n >= 3) return 'Small streak, big heart.';
  return 'Streaks are a social construct anyway.';
}

export const breakQuip = (days: number) => `Longest break: ${days} days. Recharging is a feature, not a bug.`;

export function weekdayQuip(day: string) {
  if (day === 'Saturday' || day === 'Sunday') return `${day}s were your power day. Weekends are just weekdays in disguise.`;
  if (day === 'Monday') return 'Mondays were your power day. Genuinely unhinged.';
  if (day === 'Friday') return 'Fridays were your power day. Deploying on Friday? Brave.';
  return `${day}s were your power day.`;
}

const LANGUAGE_JOKES: Record<string, string> = {
  TypeScript: 'Because `any` is a lifestyle choice.',
  JavaScript: 'undefined is not a function. But you are.',
  Python: 'Indentation is your love language.',
  Rust: 'The borrow checker approves. Mostly.',
  Go: 'if err != nil { celebrate() }',
  'C++': 'Segfaults build character.',
  C: 'Living dangerously. Manually.',
  'C#': 'Semicolons and good intentions.',
  Java: 'AbstractSingletonYearFactoryBean.',
  Kotlin: 'Java, but make it fashion.',
  Swift: 'Fast. Like your excuses for not writing tests.',
  Dart: 'Flutter-ing through life.',
  Ruby: 'Optimised for developer happiness. It worked.',
  PHP: 'Still here. Still shipping. Respect.',
  HTML: 'Yes, it counts. We checked.',
  CSS: 'Centering divs since day one.',
  SCSS: 'CSS, but with ambition.',
  Shell: 'rm -rf doubts',
  Lua: 'Small language, big plans.',
  Elixir: 'Let it crash. Gracefully.',
  Haskell: 'Purely functional. Purely vibes.',
  Vue: 'Single-file components, single-minded focus.',
  Jupyter: 'Run all cells and pray.',
  'Jupyter Notebook': 'Run all cells and pray.',
};
export const languageQuip = (lang: string) => LANGUAGE_JOKES[lang] ?? `${lang} gang. Proud members only.`;

export const repoQuip = (commits: number) => (commits >= 200
  ? 'Basically your home address.'
  : commits >= 50 ? 'Your favourite place to hang out.' : 'Your little corner of the internet.');

const PERSONA_JOKES: Record<string, string> = {
  'Night Owl': 'Sleep is just a deprecated feature.',
  'Early Bird': 'Shipping before the coffee kicks in.',
  'Daytime Coder': 'Normal working hours. Suspiciously healthy.',
  'Evening Hacker': 'Dinner can wait. The merge can’t.',
};
export const personaQuip = (persona: string) => PERSONA_JOKES[persona] ?? 'You code on your own schedule.';

export function fixQuip(n: number) {
  if (n >= 50) return `${fmt(n)} commits said “fix”. The bugs know your name.`;
  if (n >= 5) return `${fmt(n)} commits said “fix”. Bugs were found. Bugs were handled.`;
  return null;
}

export function prQuip(w: Wrapped) {
  const p = w.pullRequests;
  if (!p) return '';
  if (p.mergeRate >= 0.9) return 'Reviewers see your name and just hit approve.';
  if (p.mergeRate >= 0.6) return 'Most of them made it. The rest are in a better place.';
  return 'Some PRs are just vibes. That’s okay.';
}

export const mergeSpeedQuip = (hours: number | null) => {
  if (hours === null) return null;
  if (hours < 1) return 'Merged faster than a microwave burrito.';
  if (hours < 24) return 'Same-day delivery.';
  return 'Good things take time.';
};

export const reviewsQuip = (n: number) => (n >= 100 ? 'You read more diffs than novels.' : 'LGTM is your second language.');

export const newReposQuip = (n: number) => (n >= 10 ? `${fmt(n)} new ideas. ${plural(n, 'Repo')} graveyard: thriving.` : 'Fresh starts. Every one of them is “the one”.');

export const starsQuip = (n: number) => (n >= 50 ? 'Generous with the stars. A true patron of the arts.' : 'Starring things you’ll definitely read later.');

export const badgesQuip = (n: number) => (n >= 5 ? 'Mom would be proud. Dad would ask what a commit is.'
  : n > 1 ? 'Shiny. Put them on your fridge.'
    : n === 1 ? 'Shiny. Put it on your fridge.' : 'Badges are temporary. Vibes are forever.');

export const receiptFooter = (w: Wrapped) => pick(w, 'receipt', [
  'No refunds. Ship more next year.',
  'Thank you for shipping with us.',
  'Keep this receipt for your performance review.',
]);

export const LOADING_MESSAGES = [
  'Bribing the GitHub API…',
  'Counting your commits. Twice.',
  'Measuring caffeine-to-commit ratio…',
  'Asking your rubber duck for comments…',
  'Untangling merge conflicts…',
  'Deciding your archetype. No pressure.',
];
