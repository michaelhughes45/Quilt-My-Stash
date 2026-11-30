# Project Setup

## Overview

Scaffold the React + Vite + TypeScript app with React Router, the prototype's design tokens and fonts, light/dark theme, Vitest, ESLint, Vercel config and git. No database, auth or API yet.

## Requirements

- Scaffold with `npm create vite@latest` (React + TypeScript).
  - The folder already has `CLAUDE.md`, `AGENTS.md`, `PLAN.md`, `.mcp.json`, `.claude/`, `context/` and `prototype/`. Scaffold into a temporary folder and move the files in. **Never overwrite `CLAUDE.md`, `AGENTS.md`, `PLAN.md` or anything in `context/`, `.claude/` or `prototype/`.**
- Remove the boilerplate (counter, logos, `App.css`).
- `git init` on `main`. `.gitignore` covers `.env*` (but not `.env.example`), `node_modules`, `dist`, `.vercel`, `.playwright-mcp`, `.impeccable`, `.claude/settings.local.json`, `*.tsbuildinfo`.
- React Router with placeholder pages for every route in `context/project-overview.md` (each shows its title), and a 404 page.
- **Tokens** in `src/styles/tokens.css`, ported exactly from the prototype's `<style>` top: light on `:root`, dark twice (`@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }` and `:root[data-theme="dark"]`), fonts and `--r: 6px`. `src/styles/base.css` for body (17px Atkinson Hyperlegible, `--bg`, `--fg`), headings (Young Serif), buttons, inputs and focus ring, following the prototype.
- **Fonts**: Atkinson Hyperlegible (400, 700) and Young Serif (400) from Google Fonts in `index.html` with `preconnect` and `display=swap`.
- **Theme**: `src/lib/theme.ts` (`getThemeChoice` / `setThemeChoice`: `auto` | `light` | `dark`, localStorage key `qms-theme`, sets or removes `data-theme` on `<html>`). An inline script in `index.html` applies the stored choice before first paint. `ThemeToggle` (moon/sun, `aria-label`) on the placeholder header to prove both palettes.
- **ESLint** (Vite's flat config) plus `@typescript-eslint/no-explicit-any: error`.
- **Vitest**: `vitest.config.ts` (Node environment, `include: ['src/**/*.test.ts', 'api/**/*.test.ts', 'scripts/**/*.test.ts']`, `restoreMocks`, `unstubEnvs`). Scripts `test` (`vitest run`) and `test:watch`. One test for `theme.ts`'s choice parsing so the setup is proven.
- **Vercel**: install the Vercel CLI as a dev dependency. `vercel.json` rewrites everything that isn't `/api/*` or a file to `/index.html` (SPA deep links). `api/health.ts` returns `{ ok: true }` to prove functions run under `vercel dev`.
- Add an `app` configuration to `.claude/launch.json` (`npx vercel dev --listen 3000`, port 3000) next to the existing `prototype` one.
- **TypeScript for the server side**: Vite's template only type-checks `src/`. Add a `tsconfig` for `api/`, `scripts/` and `db/` (Node types, strict, may include `src/lib`) and reference it from `tsconfig.json`, so `tsc -b` (in `npm run build`) and ESLint also check the API and scripts.
- `.env.example` with every variable from `context/project-overview.md` (empty values, comments).
- Update `context/coding-standards.md` if anything in the scaffold differs from it.

## Files to Create / Modify

1. `package.json`: scripts `dev` (vite), `build` (`tsc -b && vite build`), `preview`, `lint`, `test`, `test:watch`
2. `index.html`: fonts, theme script, title "Quilt My Stash"
3. `src/main.tsx`, `src/App.tsx` (router), `src/pages/*.tsx` placeholders
4. `src/styles/tokens.css`, `src/styles/base.css`
5. `src/lib/theme.ts` (+ test), `src/components/ThemeToggle.tsx`
6. `api/health.ts`, `vercel.json`, `vitest.config.ts`, `.env.example`, `.gitignore`, `.claude/launch.json`

## Key Gotchas

- Check Vite, React Router and Vercel docs with Context7; don't rely on memory for config.
- `vercel dev` needs `vercel link` once (the user logs in themself). If it can't run yet, prove `api/health` in spec 03.
- Don't copy the prototype's markup or its hash router; only its tokens and look.
- Every `.ts` file in `api/` not starting with `_` becomes a Vercel function. Handler tests go in `api/_tests/`, never next to the handler (see `context/coding-standards.md`, Testing).
- Check that the SPA rewrite doesn't catch Vite's own dev requests (`/@vite/client`, `/src/...`) under `vercel dev`; the page must load and hot-reload there, not only after `vite build`.

## Testing

1. `npm run dev`: placeholder pages show Atkinson Hyperlegible body and Young Serif headings; the toggle switches light/dark with the prototype's colours; reload keeps the choice; Automatic follows the OS.
2. Deep link `/projects/abc` loads (rewrite works) under `vercel dev`; `/api/health` returns JSON.
3. `npm run lint`, `npm test`, `npm run build` all pass.

## References

- `prototype/sewing-stash.html` (`<style>` tokens, `applyTheme`)
- https://vite.dev/guide/ · https://vercel.com/docs/frameworks/vite
