# Installable App (PWA)

## Overview

Make the app installable on **both Android and iPhone** with `vite-plugin-pwa`: manifest, icons, service worker, opening standalone at `/stash`. Mom has an Android; iPhone must work just as well for anyone else.

## Requirements

- `vite-plugin-pwa` in `vite.config.ts`: `registerType: 'autoUpdate'`, manifest name "Quilt My Stash", short name "My Stash", `start_url` `/stash`, `scope` `/`, `display: standalone`, background `#F5F0E6`, theme colour spruce `#2F5D50`, icons 192 / 512 / maskable 512 and `apple-touch-icon` 180.
- Icons generated from one source SVG (a quilt block in the app colours) by `scripts/generate-icons.ts` (`npm run icons`, `sharp`) into `public/icons/`.
- Workbox: precache the built app shell and fonts; **never cache `/api/*`** (`navigateFallbackDenylist: [/^\/api\//]`, network-only for API). Quilt photos cache-first.
- **Offline copy for the fabric shop** (TanStack Query persistence, not the service worker):
  - Swap `QueryClientProvider` for `PersistQueryClientProvider` (`@tanstack/react-query-persist-client` + the storage persister the installed version recommends; check its docs first). Save to `localStorage` (the stash is a few hundred rows) under one key.
  - Persist only successful `fabrics`, `projects` and `project(id)` queries (`dehydrateOptions.shouldDehydrateQuery`), so any project she has opened before also opens offline. Photos themselves are not saved for offline use.
  - `maxAge` 30 days, and `gcTime` at least as long (otherwise the copy is dropped before it is saved). `buster` = app version + signed-in user id, so a different user or a new data shape never restores an old copy.
  - Sign out and 401 also remove the saved copy (`persister.removeClient()` as well as `queryClient.clear()`).
  - `src/hooks/useOnline.ts` (`navigator.onLine` + `online` / `offline` events, which TanStack Query's `onlineManager` also follows). While offline, Stash, Projects, a project page and Shopping show the saved copy with a solid banner "You're offline. Showing your list from 10:42" (time from the query's `dataUpdatedAt`, formatted with `src/lib/dates.ts`), and buttons that change data (Add fabric, Save, Assign fabric, Finish, photo upload) are disabled with "Needs a connection". Shopping ticks still work (they're local only).
  - Opening the installed app with no signal: the app shell loads from the precache, `RequireAuth` must not send her to `/signin` just because the session check failed with a network error; if a saved copy exists, show it.
  - With nothing saved yet: "You're offline. Connect once to see your stash here."
- `index.html`: `apple-mobile-web-app-capable`, title, status bar style, `theme-color` for light and dark (`media`).
- Opening the installed app without a session goes to `/signin`, not the Welcome page (already true via `RequireAuth`; check it).
- **Install help for both phones**, shared by the Welcome page tip and a new Menu item "Install on your phone" (`InstallApp` component):
  - **Android (Chrome)**: catch `beforeinstallprompt`, show a big **Install app** button that calls `prompt()`; if the event never fires, show "Tap ⋮ → Install app".
  - **iPhone / iPad (Safari)**: no install event exists, so show the steps "Tap Share, then Add to Home Screen" with the Share icon. iPadOS that reports as a Mac is detected by touch support.
  - Computer: both sets of steps.
  - Hidden once installed (`matchMedia('(display-mode: standalone)')` or `navigator.standalone`) and after the `appinstalled` event.
- When a new version is ready, a small toast "Updated" after reload is enough; no prompts.

## Files to Create / Modify

1. `vite.config.ts`, `index.html`
2. `scripts/generate-icons.ts`, `public/icons/*`, `public/icon-source.svg`
3. `src/lib/queryClient.ts` (persister, `maxAge`, `buster`, clear on sign-out), `src/App.tsx` (`PersistQueryClientProvider`), `src/hooks/useOnline.ts`, `src/components/OfflineBanner.tsx` (+ CSS Module), `src/components/RequireAuth.tsx` (offline case), `package.json`
4. `src/components/layout/AppMenu.tsx`, `src/components/InstallApp.tsx`, `src/hooks/useInstallPrompt.ts`, `src/lib/platform.ts` (`isStandalone`, `isIos`, `isAndroid`) (+ tests for the platform checks)

## Testing

1. `npm run build && npm run preview`: manifest and service worker load, no installability errors in DevTools, `/api/*` not served from cache.
2. Offline: load Stash, Projects, a project and Shopping, then set DevTools to Offline and reload the installed preview. All four open with the banner and the saved time, change buttons are disabled, ticks still work. Back online, the banner goes and the data refreshes. Sign out while offline-capable, then check `localStorage` holds no saved copy; sign in as a second user and none of the first user's data appears.
3. With nothing saved (fresh profile, offline), the "Connect once" message shows instead of an error or the sign-in page.
4. Install help shows the right steps with Android and iPhone user agents emulated at 375px, light and dark; the Install app button appears in desktop Chrome.
5. Real installs on both an Android phone and an iPhone wait for the deployed site (spec 22).
6. `npm test`, `npm run build` pass.
