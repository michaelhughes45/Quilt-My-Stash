# Current Feature: Project Setup

Scaffold the React + Vite + TypeScript app with React Router, the prototype's design tokens and fonts, light/dark theme, Vitest, oxlint, Vercel config and git. No database, auth or API beyond `/api/health`. Spec: `context/features/01-project-setup-spec.md`.

## Status

In Progress

## Goals

- Vite React + TS scaffolded via a temporary folder and moved in, without overwriting `CLAUDE.md`, `AGENTS.md`, `PLAN.md`, `context/`, `.claude/` or `prototype/`; boilerplate (counter, logos, `App.css`) removed
- `git init` on `main`; `.gitignore` covers `.env*` (not `.env.example`), `node_modules`, `dist`, `.vercel`, `.playwright-mcp`, `.impeccable`, `.claude/settings.local.json`, `*.tsbuildinfo`
- React Router with a placeholder page (showing its title) for every route in `project-overview.md`, plus a 404 page
- `src/styles/tokens.css` ported exactly from the prototype (light on `:root`, dark under `prefers-color-scheme` with `:not([data-theme="light"])` and under `[data-theme="dark"]`, fonts, `--r: 6px`); `src/styles/base.css` for body, headings, buttons, inputs, focus ring
- Atkinson Hyperlegible (400, 700) and Young Serif (400) from Google Fonts with `preconnect` and `display=swap`; title "Quilt My Stash"
- `src/lib/theme.ts` (`getThemeChoice` / `setThemeChoice`, `auto` | `light` | `dark`, key `qms-theme`), inline pre-paint script in `index.html`, `ThemeToggle` (moon/sun, `aria-label`) on the placeholder header
- Linting: Vite's template now ships oxlint (`.oxlintrc.json`), kept instead of ESLint, with `typescript/no-explicit-any: error`
- Vitest config (Node, includes `src/`, `api/`, `scripts/` tests, `restoreMocks`, `unstubEnvs`), `test` / `test:watch` scripts, a test for theme choice parsing
- Vercel CLI as a dev dependency; `vercel.json` SPA rewrite (not `/api/*` or files); `api/health.ts` returns `{ ok: true }`
- `app` configuration in `.claude/launch.json` (`npx vercel dev --listen 3000`) next to `prototype`
- Server-side `tsconfig` for `api/`, `scripts/`, `db/` (Node types, strict, may include `src/lib`) referenced from `tsconfig.json`, so `tsc -b` and the linter check them
- `.env.example` with every variable from `project-overview.md` (empty values, comments)
- `context/coding-standards.md` updated if the scaffold differs from it
- `npm run lint`, `npm test`, `npm run build` pass; deep link `/projects/abc` and `/api/health` work under `vercel dev`

## Notes

- **Prototype reference:** `prototype/sewing-stash.html`, the tokens at the top of its `<style>` and `applyTheme` (no page function to match yet; placeholders only). Port tokens and look only, not its markup or hash router.
- Check Vite, React Router and Vercel docs with Context7 before writing config.
- `vercel dev` needs `vercel link` once, and the user logs in themself. If it can't run yet, prove `api/health` in spec 03.
- **Deferred to spec 03 (decided 2026-11-30):** the folder isn't linked to Vercel yet. The `vercel dev` checks (deep link `/projects/abc`, `/api/health` JSON, Vite's `/@vite/client` and `/src/...` not caught by the rewrite, hot reload) run at the start of spec 03, after `npx vercel link`. Under Vite alone, deep links, fonts, both palettes and the theme toggle were checked at 375px.
- Every `.ts` in `api/` not starting with `_` becomes a Vercel function; handler tests go in `api/_tests/`.
- Check the SPA rewrite doesn't catch Vite's dev requests (`/@vite/client`, `/src/...`) under `vercel dev`; the page must load and hot-reload there.
- Manual checks: fonts on placeholder pages, toggle switches palettes, reload keeps the choice, Automatic follows the OS.

## History

<!-- Keep this updated.  Earliest to latest -->

- **2026-11-24 — Project context and Claude setup:** `context/` (project overview, coding standards, AI interaction, current feature, 21 feature specs), `.claude/skills` (`feature`, `prototype`, `research`, `cleanup`, `list-components`), `.claude/agents` (`code-scanner`, `ui-reviewer`, `auth-auditor`, `stash-math-reviewer`), `AGENTS.md`, `.mcp.json` (Neon, Context7, Playwright). `PLAN.md` and `CLAUDE.md` updated to match. No app code yet; the clickable prototype is unchanged. Then added password reset (Resend) as `06-auth-password-reset-spec`, renumbering the later specs to 07–22; email verification listed as a future enhancement.
- **2026-11-24 — Security and scalability review of the plan:** sign-up stays open (`ALLOWED_EMAILS` optional, empty in production). Email verification moved into spec 06 (`requireEmailVerification`, `/check-email`; current Better Auth won't link Google to an unconfirmed password account). Added: Origin + JSON content-type check on writes and UUID id validation (spec 03 `http.ts`), Preview-build guard in `migrate.ts`, backward-compatible migrations, Better Auth IP header and session cookie cache (04), per-account limits in `src/lib/limits.ts` (09, 13, 18, 19), foreign-key indexes and an EXPLAIN check on `fabric_summary` (overview, 09, 13), function-count check (13, 22), photo privacy/no-original-fallback/delete Blobs with project (19), CSP and other headers, Neon snapshot backups and a browser-built "Download my stash" CSV (22). `PLAN.md`, `project-overview.md`, `coding-standards.md` and the `auth-auditor` agent updated. "Delete my account" added to Future Enhancements. No app code yet.
- **2026-11-24 — Stack review: TanStack Query and offline shopping list:** reviewed the stack; kept Neon, Vite SPA, Vercel Functions, self-hosted Better Auth, Blob. Replaced the planned home-made `useApiData` hook with TanStack Query (query key factory, `useMutation` with optimistic rollback for assigning fabric, invalidation after Finish, cache cleared on sign-out / 401) from spec 10. Added an offline, read-only copy of the stash and projects for the fabric shop (spec 21: `PersistQueryClientProvider` in localStorage, 30 days, keyed to the user, offline banner, change buttons disabled, `RequireAuth` offline case); the service worker still never caches `/api/*`. Shopping list is computed from the cached projects (spec 20). Updated `PLAN.md`, `project-overview.md`, `coding-standards.md` and specs 10, 16, 17, 20, 21. No app code yet.
- **2026-11-25 — Impeccable design critique of the prototype:** installed the Impeccable skill (`.claude/skills/impeccable`, five `impeccable-*` agents, design-detector hooks in `.claude/settings.local.json`). Critique scored the prototype 26/40 (2 major, 3 minor issues). Prototype changes: safer Finish confirm (still-needed warning, short fabric, "can't be undone", rust button); a Finished celebration animation (squares laid down, binding stitched on, label sewn on; still with reduced motion); "short" replaces "over-committed"; search and Filters on one row with sort in a "Sort and filter" sheet; Projects filters in a sheet; shorter project card placeholders; shopping list with "Goes with" swatches, size hints, saved ticks, "Add it to my stash" and a "Your stash is short" group (totals removed); 8-column desktop table; form errors under their field; 44px tap targets; dark-mode placeholder contrast; Forgot password page; deep-link sign-in fix. Recorded in `PLAN.md`, `prototype/README.md` and `project-overview.md` (open question for Mom's feedback). Republished to Mom's link (version 20). No app code yet.
- **2026-11-30 — Pre-build consistency check:** read every context file, spec, skill and agent against each other and the prototype (prototype parses and runs with no console errors). Fixed: `fabric_summary` moved from spec 09 to 13 in the Roadmap; auth flow numbering; build command and `X-Frame-Options` in Deploying; `/check-email` in the route list; "short" instead of "over-committed" in `PLAN.md`, coding standards and `ui-reviewer`. API handler tests go in `api/_tests/` (Vercel deploys every other `api/*.ts` as a function). Spec 01: Vitest includes `scripts/`, a server-side tsconfig, `.gitignore` adds `.impeccable` and `settings.local.json`, a check that `vercel dev` serves Vite. Spec 03: `/api/health` proves `api/` can import `src/lib`. Spec 04: check the `[...all]` catch-all works, or add a rewrite. Spec 09: demo user is created with a confirmed email. `/feature complete` skips the push until a remote exists. No app code yet.
- **2026-11-30 — Mom approved the design critique changes:** the Finished celebration, "short" instead of "over-committed", the "Sort and filter" sheet and the shopping list changes are settled. Marked approved in `PLAN.md` and `prototype/README.md`, and the open question removed from `project-overview.md`. She also approved the "Check your email" page after sign-up.
- **2026-11-30 — Background and fabric pictures decided:** the background is Mom's two quilt photos on the pages they're on now, with no Background setting (the prototype's Patchwork, Stitching and Plain aren't built; spec 07 trimmed to match). Fabrics keep generated swatches, no fabric photos (removed from Future Enhancements). No open questions are left. Updated `PLAN.md`, `project-overview.md`, spec 07 and `prototype/README.md`; the prototype itself is unchanged.
