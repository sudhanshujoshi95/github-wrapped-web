// Response shape of GET /api/v1/wrapped/:username (github-wrapped-backend, src/stats/index.js).

export interface Named { name: string; total: number }
export interface Run { length: number; start: string | null; end: string | null }
export interface RepoRef { nameWithOwner: string; url?: string; count: number }

export interface Wrapped {
  meta: {
    username: string;
    year: number;
    from: string;
    to: string;
    isCurrentYear: boolean;
    mode: 'public' | 'authenticated';
    /** Signed-in only: what the token was granted. privateRepoAccess is null when unknown. */
    access: {
      type?: 'oauth-app' | 'github-app' | 'unknown';
      scopes: string[] | null;
      privateRepoAccess: boolean | null;
      /** GitHub App only: accounts/organisations the app is installed on. */
      installations?: { account: string | null; accountType: string | null; repositorySelection: string | null }[] | null;
    } | null;
    /** 'profile' = daily counts read from the public GitHub profile calendar; 'api' = GraphQL. */
    calendarSource?: 'profile' | 'api';
    includesPrivate: boolean;
    generatedAt: string;
    notes: string[];
  };
  profile: {
    login: string;
    name: string | null;
    avatarUrl: string;
    url: string;
    bio: string | null;
    company: string | null;
    location: string | null;
    createdAt: string;
    yearsOnGitHub: number;
    followers: number;
    following: number;
    publicRepositories: number;
  };
  summary: {
    totalContributions: number;
    commits: number;
    pullRequests: number;
    issues: number;
    reviews: number;
    repositoriesCreated: number;
    privateContributions: number;
    activeDays: number;
  };
  /** Private work GitHub counts in the totals but doesn't describe (repos, languages, commits). */
  privateWork: {
    contributions: number;
    share: number;
    detailsHidden: boolean;
    /** Private repos read directly because GitHub's contribution graph hid them. */
    recoveredRepositories?: number;
    reason: 'public_lookup' | 'needs_private_access' | 'app_not_installed' | 'reconstructed' | 'organization_restricted' | 'unknown' | null;
  };
  calendar: {
    totalContributions: number;
    activeDays: number;
    daysCounted: number;
    activeDayRatio: number;
    averagePerActiveDay: number;
    busiestDay: { date: string; count: number; weekday: string } | null;
    busiestWeek: { start: string; end: string; total: number } | null;
    busiestWeekday: Named | null;
    busiestMonth: Named | null;
    byWeekday: Named[];
    byMonth: Named[];
    weekendShare: number;
    longestStreak: Run;
    currentStreak: number | null;
    longestBreak: Run | null;
    heatmap: { date: string; count: number }[];
  };
  languages: {
    favourite: Language | null;
    count: number;
    significantCount: number;
    top: Language[];
  };
  repositories: {
    contributedTo: number;
    externalRepositories: number;
    commitsToOwnRepositories: number;
    commitsToOtherRepositories: number;
    top: (Repo & { commits: number; isOwn: boolean })[];
    created: { count: number; starsEarned: number; list: (Repo & { createdAt: string; description: string | null })[] };
    mostStarred: Repo | null;
  };
  pullRequests: {
    opened: number;
    merged: number;
    mergeRate: number;
    analyzed: number;
    sampled: boolean;
    stillOpen: number;
    closedWithoutMerge: number;
    linesAdded: number;
    linesDeleted: number;
    medianHoursToMerge: number | null;
    fastestMerge: { title: string; url: string; repository: string; minutes: number } | null;
    biggest: { title: string; url: string; repository: string; additions: number; deletions: number; changedFiles: number } | null;
    toOtherRepositories: number;
    toOpenSource: number;
    topRepositories: RepoRef[];
  } | null;
  issues: { opened: number; analyzed: number; closed: number; topRepositories: RepoRef[] } | null;
  reviews: { total: number; repositories: number; topRepositories: RepoRef[] };
  commitClock: {
    commitsAnalyzed: number;
    repositoriesSampled: number;
    hourly: number[];
    peakHour: { hour: number; label: string; commits: number };
    favouriteCommitDay: string;
    timeOfDay: { id: string; label: string; count: number; share: number }[];
    dominantTimeOfDay: { id: string; label: string; count: number; share: number };
    persona: string;
    messages: { averageLength: number; fixCommits: number; topWords: { word: string; count: number }[] };
  } | null;
  stars: {
    given: number;
    complete: boolean;
    topLanguages: { name: string; count: number }[];
    mostPopular: { nameWithOwner: string; url: string; stars: number } | null;
    recent: { nameWithOwner: string; url: string; stars: number; starredAt: string }[];
  } | null;
  persona: {
    archetype: { id: string; title: string; description: string };
    scores: Record<string, number>;
    badges: { id: string; title: string; description: string }[];
  };
  slides: SlideCard[];
}

export interface Language { name: string; color: string | null; percent: number; commits: number; repositories: number }
export interface Repo {
  name: string;
  nameWithOwner: string;
  url: string;
  isPrivate: boolean;
  stars: number;
  forks: number;
  language: string | null;
  languageColor: string | null;
}

export interface SlideCard {
  id: string;
  title: string;
  value: string | number;
  unit?: string;
  caption?: string;
  color?: string | null;
}

export interface ApiErrorBody { error: { code: string; message: string } }
