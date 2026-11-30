# App Shell

## Overview

The signed-in layout from the prototype: header, bottom nav / top tabs, menu with Appearance and Sign out, page backgrounds, page heading label, and the shared sheet and confirm components every later screen uses.

## Requirements

- `AppLayout` for all signed-in routes: header (app name, `ThemeToggle`, Menu button), `<main>`, `BottomNav` (Stash · Projects · Shopping, icons + words) on phones; top tabs at ≥900px with a rust rule under the current tab. `aria-current="page"` on the current item. Content never hides behind the bottom nav (safe-area padding).
- **Menu** (sheet): Appearance → Automatic / Light / Dark (shares `theme.ts` with the toggle); Sign out. There is no Background choice (decided 2026-11-30).
- **Background** in `src/components/layout/PageBackground.tsx`: Mom's quilt photo at full strength behind every page (`PAGE_PHOTOS` / `photoFor` from the prototype: navy flowers on Welcome, sign-in and the other account pages, Projects and project pages; triangles on Stash, fabric form, Shopping). Copy the two photos to `public/images/`. A `has-photo` class puts loose text on solid panels. Don't port the prototype's Patchwork (`drawQuilt`), Stitching or Plain backgrounds; they were only for comparing.
- `PageHeading` (title, optional actions like "Add fabric"): the sewn-on label with a dashed stitch line when over a photo.
- `Sheet` (bottom sheet on phones, centred panel ≥ 900px, focus trapped, Escape and backdrop close, focus returns to the opener) and `ConfirmSheet` (title, plain message, confirm / cancel, optional destructive style). No `alert` / `confirm` anywhere.
- `Toast` for short "Saved" / failure messages, shown near the top under the header (not above the bottom nav, where it would cover her thumb and the card numbers).
- Placeholder content for Stash, Projects and Shopping inside the shell.

## Files to Create / Modify

1. `src/components/layout/AppLayout.tsx`, `Header.tsx`, `BottomNav.tsx`, `TopTabs.tsx`, `AppMenu.tsx`, `PageBackground.tsx`, `PageHeading.tsx` (+ CSS Modules)
2. `src/components/Sheet.tsx`, `ConfirmSheet.tsx`, `Toast.tsx`
3. `src/lib/pagePhotos.ts` (which photo each route gets)
4. `public/images/quilt-flowers-navy.jpg`, `public/images/quilt-triangles.jpg`

## Key Gotchas

- Don't fade or dim the photos (decided in `PLAN.md`).
- Only two photos are used; don't copy the other two.

## Testing

1. 375px and 1280px, light and dark, over both photos: nav, menu, headings readable; nothing under the bottom nav.
2. Keyboard: menu and sheets open, trap focus, close with Escape, return focus.
3. Compare with the prototype side by side (`/prototype run`).
4. `npm test`, `npm run build` pass.
