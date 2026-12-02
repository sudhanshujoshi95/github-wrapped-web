const ORIGIN = 'https://githubwrapped.sjbuilds.dev';
export const SITE_TITLE = 'GitHub Wrapped 2026: Your Year in Code, Unwrapped';

/**
 * Sets the tab title and the canonical link for the page being shown. Individual Wrapped
 * links (?u=…) keep the home page as canonical, so search engines index one strong page
 * instead of thousands of thin per-user copies.
 */
export function setPageMeta(title: string, path = '/') {
  document.title = title;
  const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (link) link.href = `${ORIGIN}${path}`;
}
