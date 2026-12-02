import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

const DEFAULT_API = 'https://github-wrapped-backend.vercel.app'

/**
 * Content Security Policy for production builds. The GitHub token lives in this page while a
 * signed-in user views their Wrapped, so the page may only run its own scripts and only talk
 * to the Wrapped API. (Dev mode skips it: Vite's dev server injects inline scripts.)
 */
function contentSecurityPolicy(apiUrl: string): Plugin {
  const api = new URL(apiUrl).origin
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    // style attributes (React/Motion) need 'unsafe-inline'; no inline <script> is allowed.
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',
    // blob: = the share-card preview drawn on this device
    "img-src 'self' data: blob: https://avatars.githubusercontent.com https://github.com",
    `connect-src 'self' ${api}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: (html) =>
      html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`),
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), contentSecurityPolicy(env.VITE_API_URL || DEFAULT_API)],
  }
})
