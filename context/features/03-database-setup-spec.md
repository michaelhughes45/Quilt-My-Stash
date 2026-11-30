# Database Setup

## Overview

Connect to Neon with `@neondatabase/serverless`, add a plain-SQL migration runner, validated server env and the shared API helpers. No app tables yet beyond a smoke test.

## Requirements

- **First, carried over from spec 01:** the user runs `npx vercel link` once (personal account, new project `quilt-my-stash`, directory `./`, no settings changes, don't connect Git). Then under `vercel dev` check: deep link `/projects/abc` loads, `/api/health` returns JSON, Vite's `/@vite/client` and `/src/...` aren't caught by the `vercel.json` rewrite, and hot reload works. Linking creates no deployment.
- Neon project `quilt-my-stash` with branches `production` (default) and `development`. The user creates it or approves it via the Neon MCP; record the project and branch IDs in `CLAUDE.md` (Neon section).
- `.env` (user pastes the connection strings) with the development `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct), and `DEMO_SEED_HOST` = the development pooled host.
- `api/_lib/env.ts`: Zod schema for every server variable in `context/project-overview.md`, parsed once; later specs make their variables required when they start using them.
- `api/_lib/db.ts`: `sql` (neon HTTP tagged template) and `getPool()` (one `Pool` per instance, for transactions and Better Auth), plus `withTransaction(fn)` (`BEGIN` / `COMMIT` / `ROLLBACK`, always releases the client).
- `api/_lib/http.ts`: `json(res, status, body)`, `methods({ GET, POST, ... })` (405 otherwise), `parse(schema, input)` → 400 with `fieldErrors`, and a top-level catch that logs and returns 500 with a friendly message.
  - `methods()` refuses POST/PUT/PATCH/DELETE with 403 unless `Origin` equals the origin of `BETTER_AUTH_URL` and `Content-Type` is `application/json` (cross-site request protection for our own functions; Better Auth guards its own routes).
  - `idParam` (`z.string().uuid()`) for `?id=`: a malformed id becomes 404, never a Postgres error.
- `src/lib/limits.ts`: the per-account caps from `context/project-overview.md` (Account limits) as constants, used from spec 09 on.
- `src/types/api.ts`: `ApiResult<T>`.
- `scripts/migrate.ts` (`npm run db:migrate`, `tsx`): creates `schema_migrations (name text primary key, applied_at timestamptz)`, applies each `db/migrations/*.sql` not yet recorded, in name order, each in its own transaction, using `DATABASE_URL_UNPOOLED`. Prints what it applied.
  - **Preview guard:** when `VERCEL` is set and `VERCEL_ENV` isn't `production`, it prints "Migrations skipped on a Preview build" and exits 0 without connecting. A Preview build can never change the production database, even if its variables are shared by mistake. (Pure `shouldMigrate(env)` with tests.)
  - Migrations must be backward-compatible with the code that's live while they run (add first, remove in a later migration).
- `db/migrations/001-init.sql`: `create extension if not exists pgcrypto;` (for `gen_random_uuid()` if needed) and nothing else.
- `npm run db:test` (`scripts/test-db.ts`): runs `select now()` and lists tables.
- `api/health.ts` also checks the database (`select 1`) and imports `src/lib/limits.ts`, proving under `vercel dev` that a function can import shared code from `src/lib/` (ESM, `"type": "module"`). If it fails at runtime with a module-not-found error, fix the import style now, before every later spec depends on it.

## Files to Create / Modify

1. `api/_lib/env.ts`, `api/_lib/db.ts`, `api/_lib/http.ts` (+ tests in `api/_lib/http.test.ts` including the origin / content-type check and bad ids, and `withTransaction` with a mocked pool)
2. `scripts/migrate.ts` (+ test for `shouldMigrate`), `scripts/test-db.ts`, `db/migrations/001-init.sql`, `src/lib/limits.ts`
3. `src/types/api.ts`, `package.json` scripts, `CLAUDE.md`

## Key Gotchas

- Neon MCP: always pass `project_id` and `branch_id`; never touch `production` (see `CLAUDE.md`).
- The HTTP `sql` driver can't hold an interactive transaction; use the `Pool` for that. Check the current driver docs with Context7.
- `numeric` comes back as a string. Add `toQty()` in `api/_lib/rows.ts` now (uses `roundQty` from spec 02).

## Testing

1. `npm run db:migrate` twice: first applies `001-init`, second applies nothing. With `VERCEL=1 VERCEL_ENV=preview` it skips without connecting.
2. `npm run db:test` and `/api/health` under `vercel dev` report the database is reachable.
3. `npm test`, `npm run build` pass.
