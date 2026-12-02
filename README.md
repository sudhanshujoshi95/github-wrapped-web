# GitHub Wrapped — web

A Spotify-Wrapped-style story of your year on GitHub, built with React 19, Vite and
[Motion](https://motion.dev). It replaces the old Flutter app and reads its data from
[github-wrapped-backend](https://github.com/sudhanshujoshi95/github-wrapped-backend).

## Run it

```bash
npm install
npm run dev                           # http://localhost:5173
```

By default the app talks to the deployed API at https://github-wrapped-backend.vercel.app.
To work against a local backend instead, run it (`npm run dev` in `../github-wrapped-backend`)
and put `VITE_API_URL=http://localhost:3000` in `.env.local`.

`npm run build` type-checks and builds the app into `dist/`, which can be hosted on any static host
(Vercel, Netlify, GitHub Pages). It needs no rewrites, because state lives in the query string.

## What's in it

- **Landing page:** enter a username, choose a year, or sign in with GitHub to include private
  work. The sign-in button only appears when the API has OAuth configured.
- **Story player:** full-screen slides with progress bars. Tap right for next, tap left for back,
  press and hold to pause. On a keyboard, use ← / → / space / esc. On desktop the story is shown
  as a phone-sized card.
- **Slides:** intro count-up, biggest day on an animated contribution heatmap, a streak strip
  that lights up day by day, growing month bars, language bars, top repositories, a 24-hour
  commit-clock dial, a pull request merge-rate ring, reviews, new repos, stars, an archetype
  card that flips in with confetti, badges, and a summary card with Replay and Share.
- **Links:** `?u=octocat&year=2025` opens anyone's Wrapped directly, and `&s=4` starts at slide 4.
- **Reduced motion:** animations are toned down when the OS asks for reduced motion.

## Structure

```
src/App.tsx               view state (landing → loading → story / error), URL + sign-in handling
src/api.ts                API client
src/types.ts              response types (mirror the API's src/stats)
src/components/Story.tsx  the story player
src/components/Screens.tsx landing, loading, error screens
src/slides/slides.tsx     one component per slide
src/slides/story.tsx      maps the API's slide list to slide components + colour palettes
src/slides/viz.tsx        heatmap, bars, clock dial, ring, streak strip, confetti
```

## Sign-in setup

Set these on the API: `OAUTH_SUCCESS_REDIRECT_URL` should be this app's URL (for example
`http://localhost:5173/`), and `CORS_ORIGINS` should include it. After sign-in the API
redirects back with `#access_token=…`. The app keeps that token in `sessionStorage` for the
tab and removes it from the address bar.
