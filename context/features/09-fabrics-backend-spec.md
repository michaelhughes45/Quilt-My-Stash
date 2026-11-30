# Fabrics Backend

## Overview

Fabrics and categories in the database, the `fabric_summary` view (spoken for starts at 0 until projects exist), the `/api/fabrics` and `/api/categories` functions, and a demo user with the prototype's sample stash. No UI (spec 10).

## Requirements

- Migration `003-fabrics.sql`: `categories`, `fabrics`, `fabric_categories` exactly as in `context/project-overview.md` (Data Model), including the foreign-key indexes (`fabric_categories_category`). The `fabric_summary` view comes in spec 13 once allocations exist; until then the list query returns `spoken_for = 0` and no project names.
- Types in `src/types/fabrics.ts`: `Fabric` (camelCase, `qty` number, `categories: { id, name }[]`, `spokenFor`, `projectNames`, `available`, `overCommitted`), `Category`.
- `src/lib/validations/fabrics.ts`: `fabricSchema` — `kind` enum; precut requires `precutType` (1–60) and a whole-number `qty`; yardage requires `name` (1–120) and allows fractions; `fabricType`, `collection`, `maker` ≤ 80; `notes` ≤ 2000; `qty` 0–9999 (strings parsed with `parseQty`); `dateAdded` `YYYY-MM-DD` (defaults to the request's `today`); `categoryNames: string[]` (≤ 20, each 1–40). Empty strings → null.
- `api/fabrics.ts`:
  - `GET` → every fabric of the user with categories (one query, `json_agg`), newest first. `GET ?id=` → one fabric or 404.
  - `POST` → create; categories by name, creating missing ones (case-insensitive match) in the same transaction. 201.
  - `PUT ?id=` → update, replacing its categories in a transaction.
  - `DELETE ?id=` → delete (allocation handling comes in spec 13).
- `api/categories.ts`: `GET` list (with fabric counts), `POST` create, `PUT ?id=` rename (unique per user → field error), `DELETE ?id=` (removes it from fabrics, keeps the fabrics).
- Every query `where user_id = ${user.id}`; ids from another user → 404. `?id=` goes through `idParam` (spec 03), so a non-UUID is also 404.
- **Account limits** (`src/lib/limits.ts`): creating a fabric past 5,000 or a category past 100 (including categories created on the fly) → 400 with a plain message ("You've reached the limit of 5,000 fabrics."). Count in the same transaction as the insert.
- **Seed** `db/seed.ts` (`npm run db:seed`, `tsx`): refuses unless the `DATABASE_URL` host equals `DEMO_SEED_HOST` and `NODE_ENV` isn't production. Creates or reuses the demo user (`src/lib/demoUser.ts`: `demo@quiltmystash.test` and a password, created through Better Auth's API so it can sign in, with `emailVerified: true` because spec 06 requires confirmed emails), then replaces their categories and fabrics with the prototype's `seed()` data (swatches are derived, not stored). Safe to re-run.

## Files to Create / Modify

1. `db/migrations/003-fabrics.sql`, `db/seed.ts`, `src/lib/demoUser.ts`
2. `api/fabrics.ts`, `api/categories.ts` (+ tests in `api/_tests/`), `api/_lib/rows.ts` (`toFabric`)
3. `src/types/fabrics.ts`, `src/lib/validations/fabrics.ts` (+ test), `src/lib/dates.ts` (`localToday`, `isDateStr`, `formatDay`) (+ test)

## Key Gotchas

- `numeric` arrives as a string: always `toQty()`.
- Don't trust `user_id` in the body; ignore it.
- Category uniqueness is `lower(name)` per user; "christmas" and "Christmas" are the same.

## Testing

1. Handler tests: 401 without a session, 403 for a write from another origin, 400 validation (precut with a fraction, yardage without a name), 404 for another user's id and for a non-UUID id, categories created on the fly, rename clash, fabric and category limits.
2. `npm run db:seed` twice → same data, no duplicates; demo user can sign in.
3. `curl` (signed in) `GET /api/fabrics` returns the sample stash.
4. `npm test`, `npm run build` pass.
