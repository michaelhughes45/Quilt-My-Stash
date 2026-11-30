# Current Feature: Fractions Library

Pure helpers for typing and showing quantities as fractions, used by every form, list and API handler. No UI. Spec: `context/features/02-fractions-lib-spec.md`.

## Status

In Progress

## Goals

- `src/lib/fractions.ts` with `parseQty(input): number | null` accepting `"2"`, `"1.5"`, `".5"`, `"3/4"`, `"1 1/2"`, `"1-1/2"`, `"1½"`, `"1 ½"` and ¼ ½ ¾ ⅛ ⅜ ⅝ ⅞ ⅓ ⅔; trims whitespace; `null` for empty, negative, `x/0`, unreadable or over 9999
- `formatQty(n)` rounds to the nearest ⅛: `"1 ½"`, `"¾"`, `"2"`, `"0"`; values that round up become the next whole (`1.97` → `"2"`)
- `formatQtyUnit(n, unit, precutType?)` → `"1 ½ yd"`, `"1 Charm Pack"`, `"3 Charm Packs"`, `"1 zipper"`; `unitFor(kind)` maps precut → `precuts`, yardage → `yards`
- `isWholeNumber`, `qtyEquals`, `isPositive` with a 1e-6 tolerance; `roundQty` to 3 decimals (matches `numeric(8,3)`)
- `QUICK_YARDS = [0.25, 0.5, 0.75, 1]` for `QtyInput`
- `src/lib/fractions.test.ts`: table-driven tests for every input form, the `null` cases, rounding (`0.06`, `0.0625`, `0.9999`, `1.9375`), unit plurals and precut names, and `qtyEquals(0.125 * 8, 1)`
- `npm test`, `npm run lint` and `npm run build` pass

## Notes

- No prototype screen: this ports the prototype's `parseQty` and `fmtNum` (`prototype/sewing-stash.html`, around line 475). `fmtNum` already rounds to the nearest ⅛ with `Math.round(n * 8)`, so `formatQty` matches it.
- Differences from the prototype's `parseQty`, to record in the History entry when done:
  - returns `null` instead of `NaN`
  - adds `1-1/2`, `⅓` / `⅔`, the 9999 maximum and rejecting negatives
  - the prototype strips "yd" / "yards" from the input; kept (Mom may type "2 yds")
  - stricter: one number, one fraction, or a whole number plus a proper fraction (the prototype summed any list, so "1 1 1" was 3)
  - input over 40 characters is refused before any regex runs (found in review: long input took ~0.5 s)
- Precut counts are whole numbers, but `parseQty` doesn't enforce it; the fabric schema does (spec 09).
- No `Intl` or locale formatting: Mom types `.` decimals.
- Check the `PLAN.md` Verification case: `1 1/2` → 1.5 → `"1 ½"`.

## History

<!-- Keep this updated.  Earliest to latest -->

- **2026-11-24 — Project context and Claude setup:** `context/` (project overview, coding standards, AI interaction, current feature, 21 feature specs), `.claude/skills` (`feature`, `prototype`, `research`, `cleanup`, `list-components`), `.claude/agents` (`code-scanner`, `ui-reviewer`, `auth-auditor`, `stash-math-reviewer`), `AGENTS.md`, `.mcp.json` (Neon, Context7, Playwright). `PLAN.md` and `CLAUDE.md` updated to match. No app code yet; the clickable prototype is unchanged. Then added password reset (Resend) as `06-auth-password-reset-spec`, renumbering the later specs to 07–22; email verification listed as a future enhancement.
- **2026-11-24 — Security and scalability review of the plan:** sign-up stays open (`ALLOWED_EMAILS` optional, empty in production). Email verification moved into spec 06 (`requireEmailVerification`, `/check-email`; current Better Auth won't link Google to an unconfirmed password account). Added: Origin + JSON content-type check on writes and UUID id validation (spec 03 `http.ts`), Preview-build guard in `migrate.ts`, backward-compatible migrations, Better Auth IP header and session cookie cache (04), per-account limits in `src/lib/limits.ts` (09, 13, 18, 19), foreign-key indexes and an EXPLAIN check on `fabric_summary` (overview, 09, 13), function-count check (13, 22), photo privacy/no-original-fallback/delete Blobs with project (19), CSP and other headers, Neon snapshot backups and a browser-built "Download my stash" CSV (22). `PLAN.md`, `project-overview.md`, `coding-standards.md` and the `auth-auditor` agent updated. "Delete my account" added to Future Enhancements. No app code yet.
- **2026-11-24 — Stack review: TanStack Query and offline shopping list:** reviewed the stack; kept Neon, Vite SPA, Vercel Functions, self-hosted Better Auth, Blob. Replaced the planned home-made `useApiData` hook with TanStack Query (query key factory, `useMutation` with optimistic rollback for assigning fabric, invalidation after Finish, cache cleared on sign-out / 401) from spec 10. Added an offline, read-only copy of the stash and projects for the fabric shop (spec 21: `PersistQueryClientProvider` in localStorage, 30 days, keyed to the user, offline banner, change buttons disabled, `RequireAuth` offline case); the service worker still never caches `/api/*`. Shopping list is computed from the cached projects (spec 20). Updated `PLAN.md`, `project-overview.md`, `coding-standards.md` and specs 10, 16, 17, 20, 21. No app code yet.
- **2026-11-25 — Impeccable design critique of the prototype:** installed the Impeccable skill (`.claude/skills/impeccable`, five `impeccable-*` agents, design-detector hooks in `.claude/settings.local.json`). Critique scored the prototype 26/40 (2 major, 3 minor issues). Prototype changes: safer Finish confirm (still-needed warning, short fabric, "can't be undone", rust button); a Finished celebration animation (squares laid down, binding stitched on, label sewn on; still with reduced motion); "short" replaces "over-committed"; search and Filters on one row with sort in a "Sort and filter" sheet; Projects filters in a sheet; shorter project card placeholders; shopping list with "Goes with" swatches, size hints, saved ticks, "Add it to my stash" and a "Your stash is short" group (totals removed); 8-column desktop table; form errors under their field; 44px tap targets; dark-mode placeholder contrast; Forgot password page; deep-link sign-in fix. Recorded in `PLAN.md`, `prototype/README.md` and `project-overview.md` (open question for Mom's feedback). Republished to Mom's link (version 20). No app code yet.
- **2026-11-30 — Pre-build consistency check:** read every context file, spec, skill and agent against each other and the prototype (prototype parses and runs with no console errors). Fixed: `fabric_summary` moved from spec 09 to 13 in the Roadmap; auth flow numbering; build command and `X-Frame-Options` in Deploying; `/check-email` in the route list; "short" instead of "over-committed" in `PLAN.md`, coding standards and `ui-reviewer`. API handler tests go in `api/_tests/` (Vercel deploys every other `api/*.ts` as a function). Spec 01: Vitest includes `scripts/`, a server-side tsconfig, `.gitignore` adds `.impeccable` and `settings.local.json`, a check that `vercel dev` serves Vite. Spec 03: `/api/health` proves `api/` can import `src/lib`. Spec 04: check the `[...all]` catch-all works, or add a rewrite. Spec 09: demo user is created with a confirmed email. `/feature complete` skips the push until a remote exists. No app code yet.
- **2026-11-30 — Mom approved the design critique changes:** the Finished celebration, "short" instead of "over-committed", the "Sort and filter" sheet and the shopping list changes are settled. Marked approved in `PLAN.md` and `prototype/README.md`, and the open question removed from `project-overview.md`. She also approved the "Check your email" page after sign-up.
- **2026-11-30 — Background and fabric pictures decided:** the background is Mom's two quilt photos on the pages they're on now, with no Background setting (the prototype's Patchwork, Stitching and Plain aren't built; spec 07 trimmed to match). Fabrics keep generated swatches, no fabric photos (removed from Future Enhancements). No open questions are left. Updated `PLAN.md`, `project-overview.md`, spec 07 and `prototype/README.md`; the prototype itself is unchanged.
- **2026-11-30 — Project setup (spec 01):** Vite 8 + React 19 + TypeScript 7 (strict) app with React Router 8 (`createBrowserRouter`), a placeholder page for every route plus a 404, under a temporary header (replaced in spec 07). `tokens.css` ported value for value from the prototype (plus `color-scheme: light`), `base.css`, Google Fonts, spool favicon. `theme.ts` (Automatic / Light / Dark, key `qms-theme`; the header toggle goes back to Automatic when it would match the phone) with tests, a pre-paint script in `index.html`, `ThemeToggle`. Kept the template's **oxlint** instead of ESLint (`typescript/no-explicit-any: error`). Vitest, `tsconfig.server.json` for `api/`, `scripts/`, `db/`, Vercel CLI, `vercel.json` SPA rewrite, `api/health.ts`, `.env.example`, `app` launch config. Git started on `main`. Not linked to Vercel yet: the `vercel dev` checks moved to the start of spec 03.
