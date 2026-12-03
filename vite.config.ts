import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

// https://vite.dev/config/
export default defineConfig({
  // Part of the saved offline copy's key: a new version never restores a copy with an old data shape.
  define: { __APP_VERSION__: JSON.stringify(version) },
  // `npm run preview` tries the built app (with its service worker) against `vercel dev` on port 3000.
  // The API only accepts writes from BETTER_AUTH_URL, so the proxy says it's from there.
  preview: {
    proxy: { '/api': { target: 'http://localhost:3000', headers: { origin: 'http://localhost:3000' } } },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Registered from src/lib/serviceWorker.ts, so the app can say "Updated" after the reload.
      injectRegister: false,
      manifest: {
        name: 'Quilt My Stash',
        short_name: 'My Stash',
        description: 'Your fabric stash, quilt projects and shopping list.',
        id: '/',
        start_url: '/stash',
        scope: '/',
        display: 'standalone',
        background_color: '#F5F0E6',
        theme_color: '#2F5D50',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The app shell. The quilt photos are cached as they're used (below), not all up front.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['icon-source.svg'],
        navigateFallback: '/index.html',
        // Never answer an /api request (including sign-in) from the service worker.
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        // A new version takes over at once (then the page reloads into it): no "update ready" prompt.
        skipWaiting: true,
        clientsClaim: true,
        runtimeCaching: [
          { urlPattern: ({ url }) => url.pathname.startsWith('/api/'), handler: 'NetworkOnly' },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/images/'),
            handler: 'CacheFirst',
            options: { cacheName: 'quilt-photos', expiration: { maxEntries: 10 } },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
