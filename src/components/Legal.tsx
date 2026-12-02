import type { ReactNode } from 'react';
import { PageShell, SiteFooter } from './Screens';

const UPDATED = '2 December 2026';

function LegalPage({ title, children, onHome }: { title: string; children: ReactNode; onHome: () => void }) {
  return (
    <PageShell onHome={onHome}>
      <main className="wrap legal">
        <div className="mono label">✦ Last updated {UPDATED}</div>
        <h1 className="display">{title}</h1>
        {children}
        <p><button className="link" onClick={onHome}>← Back to GitHub Wrapped</button></p>
      </main>
      <SiteFooter />
    </PageShell>
  );
}

/**
 * Plain-language privacy policy. It describes what this code actually does; keep it in sync
 * when data handling changes (sign-in, caching, analytics, third parties).
 */
export function PrivacyPolicy({ onHome }: { onHome: () => void }) {
  return (
    <LegalPage title="Privacy Policy" onHome={onHome}>
      <p className="legal-lead">
        GitHub Wrapped turns a year of GitHub activity into a story. It's built and run by SjBuilds
        (<a href="https://sjbuilds.dev" target="_blank" rel="noopener">sjbuilds.dev</a>). This page explains what data it
        touches, why, and for how long. The short version: we read GitHub data to build your Wrapped, we don't sell or
        share it, and we don't keep your GitHub sign-in.
      </p>

      <h2>Looking up a username</h2>
      <p>
        When you type a username, our server fetches that account's <b>public</b> GitHub data from GitHub: profile,
        contribution calendar, public repositories, pull requests, issues and stars. It also reads the account's public
        contribution calendar on github.com. To keep the site fast, results are cached briefly: in our server's memory for
        up to 15 minutes, and by our hosting provider's CDN for up to 24 hours for past years (10 minutes for the current
        year). Nothing is written to a database.
      </p>

      <h2>Signing in with GitHub</h2>
      <ul>
        <li>Sign-in uses our GitHub App, <b>Year Unwrapped</b>, which has <b>read-only</b> access. It can't change anything on your account or in your repositories.</li>
        <li>GitHub gives your browser an access token that <b>expires after 8 hours</b>. It's kept in your browser tab's session storage, which is cleared when you close the tab, and sent only to our API to fetch your data. <b>We never store it on our servers.</b> GitHub's long-lived refresh token is discarded and never reaches your browser.</li>
        <li>If you install the app on your account or organisation, it can read the repositories you choose, so private work can be included. We read them only to calculate your stats while you view your Wrapped. Results are cached in server memory for up to 15 minutes and never stored.</li>
        <li><b>Sign out</b> revokes the token. You can also revoke access at any time in GitHub: <i>Settings → Applications</i>, or uninstall the app from <i>Settings → Applications → Installed GitHub Apps</i>.</li>
      </ul>

      <h2>Usage statistics</h2>
      <p>
        We count how many Wrapped stories are viewed and shared so we know whether people find this useful. For each view
        or share we record the year, whether you were signed in, the date, and for shares the method (for example
        "download" or "WhatsApp"), theme and image size. To count unique people we store a <b>salted one-way hash</b> of
        the GitHub username, <b>never the username itself</b>. We don't use advertising or tracking cookies, don't follow you
        across other sites, and don't record your IP address for statistics.
      </p>

      <h2>Cookies and browser storage</h2>
      <ul>
        <li>One short-lived (10 minute) technical cookie is set on our API while you sign in, to protect the sign-in from forgery. It's removed when sign-in finishes.</li>
        <li>Session storage holds your sign-in token and its expiry, for the current tab only.</li>
        <li>That's all: no analytics or advertising cookies.</li>
      </ul>

      <h2>Sharing your card</h2>
      <p>
        Share images are drawn on your own device. When you share, the image and link go wherever you choose (Instagram,
        WhatsApp, X…), under that service's terms. Shared links open the public Wrapped for that username.
      </p>

      <h2>Services we rely on</h2>
      <ul>
        <li><b>GitHub</b>: the source of all data, and sign-in.</li>
        <li><b>Vercel</b>: hosting. Like any web host, Vercel processes standard request logs (such as IP addresses) to run and protect the service.</li>
        <li><b>Upstash</b>: stores the anonymous usage counters described above.</li>
        <li><b>Google Fonts</b>: the site's fonts are loaded from Google's servers, which receive your IP address when they do.</li>
      </ul>

      <h2>Your choices</h2>
      <p>
        You can use the site without signing in. You can sign out, revoke the app, or uninstall it from GitHub at any time.
        To ask a question or request anything about your data, contact us via <a href="https://sjbuilds.dev" target="_blank" rel="noopener">sjbuilds.dev</a>.
      </p>

      <h2>Changes</h2>
      <p>If how we handle data changes, we'll update this page and the date at the top.</p>
    </LegalPage>
  );
}

export function TermsOfUse({ onHome }: { onHome: () => void }) {
  return (
    <LegalPage title="Terms of Use" onHome={onHome}>
      <p className="legal-lead">
        By using GitHub Wrapped you agree to these terms. They're short, we promise.
      </p>
      <h2>The service</h2>
      <p>
        GitHub Wrapped is a free, independent project by SjBuilds that visualises GitHub activity. It isn't affiliated with,
        endorsed by or sponsored by GitHub, Inc. “GitHub” and the GitHub logo are trademarks of GitHub, Inc.
      </p>
      <h2>Fair use</h2>
      <ul>
        <li>Use the site for personal, non-commercial fun: unwrap your year, or a friend's public profile.</li>
        <li>Don't scrape it, overload it, or try to get around rate limits or security measures.</li>
        <li>Don't use it to harass anyone. Public lookups only show what GitHub already shows publicly.</li>
      </ul>
      <h2>Accuracy</h2>
      <p>
        Stats are calculated from what GitHub's APIs return and can differ from numbers shown elsewhere. Some figures are
        estimates based on samples, as noted in the app. The jokes are jokes.
      </p>
      <h2>Your content</h2>
      <p>
        Images you generate are yours to share. Each one includes a small credit and link back to GitHub Wrapped.
      </p>
      <h2>No warranty</h2>
      <p>
        The service is provided “as is”, without warranties of any kind. To the extent the law allows, SjBuilds isn't liable
        for any damages arising from its use. We may change or discontinue the service at any time.
      </p>
      <h2>Contact</h2>
      <p>Questions? Reach out via <a href="https://sjbuilds.dev" target="_blank" rel="noopener">sjbuilds.dev</a>.</p>
    </LegalPage>
  );
}
