# Coding Standards

## TypeScript

- Strict mode enabled, in both `src/` and `api/`
- No `any` types - use proper typing or `unknown` (enforced by oxlint `typescript/no-explicit-any` in `.oxlintrc.json`)
- Define interfaces for component props and for shapes that have no other source
- Derive types instead of duplicating them: `z.infer<typeof schema>` for form/API input; row and view types live once in `src/types/`
- Use type inference where obvious, explicit types where helpful

## React (Vite single-page app)

- Functional components only (no class components)
- Use hooks for state and side effects
- Keep components focused - one job per component
- Extract reusable logic into custom hooks
- Don't use `useEffect` to compute values derivable from props/state, and never load data with ad-hoc `useEffect` + `fetch`
- Server data goes through **TanStack Query** (`@tanstack/react-query`): one `useQuery` hook per resource in `src/hooks/` (`useFabrics`, `useProjects`, `useProject`, `useCategories`) calling `src/lib/api.ts`. Query keys come from one factory in `src/lib/queryKeys.ts`, never inline arrays
- Writes use `useMutation`; on success, invalidate every query the change affects (assigning fabric changes both `fabrics` and `projects`). Don't copy server data into `useState`
- Signing out (and a 401 from the API) clears the query cache and its saved offline copy, so the next person on the device never sees the last person's stash
- Routing with React Router. Routes: `/`, `/signin`, `/signup`, `/check-email`, `/forgot-password`, `/reset-password`, `/stash`, `/stash/new`, `/stash/:id`, `/projects`, `/projects/new`, `/projects/:id`, `/shopping`
- Filter, sort and view state (Ongoing / Finished) live in the URL query string, so the back button and saved shortcuts work
- Optimistic updates for quick actions (assigning fabric, editing an assigned amount) with `useMutation`'s `onMutate` / `onError` (restore the snapshot) / `onSettled` (invalidate), and a plain message on failure
- **Offline**: the last good copy of the stash and projects is saved on the device (see spec 21) so the shopping list and stash still open with no signal. While offline, show "You're offline. Showing your list from 10:42", and disable buttons that change data with a plain reason; never queue writes to send later

## API (Vercel Functions in `api/`)

- One file per resource (`api/fabrics.ts`, `api/projects.ts`, ...), switching on the HTTP method; `api/_lib/` holds shared server code and is not a route (the leading underscore)
- Every function except `/api/auth/*` starts with `const user = await requireUser(req)` (401 if no session) before reading the body or touching the database
- Validate the query string and body with Zod; bad input → 400 with field errors
- Responses are JSON: `{ data }` on success, `{ error, fieldErrors? }` on failure (`ApiResult<T>` in `src/types/api.ts`)
- Status codes: 200/201 success, 400 invalid input or over an account limit, 401 no session, 403 write from another origin, 404 not found **or not yours** (including an `id` that isn't a valid UUID), 405 wrong method, 409 conflict, 500 unexpected
- Every `?id=` and body id is validated with `z.string().uuid()` before it reaches SQL; a bad id is a 404, never a Postgres error and a 500
- Writes (POST/PUT/DELETE) are refused with 403 unless `Origin` equals `BETTER_AUTH_URL` and `Content-Type` is `application/json` (done once in `methods()` in `api/_lib/http.ts`, not per handler)
- Inserts check the account limits in `src/lib/limits.ts` (count in the same query or transaction as the insert)
- Log the real error on the server; return a friendly message. Never send raw SQL or driver errors to the client
- `api/` may import pure modules from `src/lib/` (fractions, project types, validations). It must never import React or browser code, and `src/` must never import from `api/`
- The front end calls the API only through `src/lib/api.ts` (typed fetch wrapper that sends cookies and turns `{ error }` into a thrown `ApiError`)

## Database (Neon Postgres, plain SQL)

- Access through `@neondatabase/serverless` in `api/_lib/db.ts`: the `sql` tagged template for single queries, and a `Pool` client with `BEGIN` / `COMMIT` for interactive transactions (Finish project). Better Auth uses the same `Pool`
- **Always parameterize**: `` sql`select * from fabrics where id = ${id} and user_id = ${user.id}` ``. Never build SQL by string concatenation. Dynamic sort columns come from a fixed allow-list
- Schema changes are numbered SQL files in `db/migrations/` (`001-init.sql`, `002-auth.sql`, ...), applied in order by `npm run db:migrate` (`scripts/migrate.ts`, records each in `schema_migrations`). Never edit a migration that has been applied; add a new one. No ad-hoc DDL against any branch
- Production only gets migrations through the deploy build (`npm run db:migrate` before `vite build`), and `scripts/migrate.ts` skips any Vercel build whose `VERCEL_ENV` isn't `production`
- Migrations are backward-compatible with the code that's live while they run: add first, remove in a later migration
- Every foreign key and `user_id` column gets an index in the same migration (Postgres doesn't add them). Check new list queries with `EXPLAIN` on the development branch
- Better Auth tables come from the Better Auth CLI's SQL output, saved as a migration
- `snake_case` in SQL; rows are mapped to `camelCase` view types at the API boundary in one place per resource (`api/_lib/rows.ts`)
- `numeric` columns arrive from the driver as strings. Convert them with `toQty()` at the boundary; never do math on the raw value
- Writes that change more than one row go in a transaction (Finish project, replacing a fabric's categories, deleting a fabric)
- Totals like spoken-for come from the `fabric_summary` view, not from sums repeated in each endpoint

## Security and Data Ownership

- **Every `/api` function is a public HTTP endpoint.** Anyone can call it with any arguments. Every function must:
  1. Get the user with `requireUser(req)` from `api/_lib/auth.ts`
  2. Validate all input with Zod
  3. Check ownership of any id it receives
- `fabrics`, `categories` and `projects` are scoped with `where user_id = ${user.id}`, with the id taken from the session, never from the query string or body
- Child tables (components, allocations, notes, images, fabric_categories) are scoped **through their parent**: join to `projects` / `fabrics` and filter by `user_id` in the same query. Updating or deleting by id checks ownership in the same statement
- An allocation may only join a fabric and a component that belong to the same user
- `RequireAuth` in the front end is only a redirect, not a security boundary
- Zod schemas set limits: `.trim().min(1).max(...)` on names, `.max(...)` on notes and captions, `qty` `min(0).max(9999)`
- `ALLOWED_EMAILS`, when set, is enforced on every account-creation path (empty in production: sign-up is open)
- Email/password accounts must confirm their email before signing in (`requireEmailVerification`). Never set Better Auth's `trustedProviders`, and never turn off `requireLocalEmailVerified`: they let a Google sign-in join an account whose email was never proven
- Better Auth rate limiting reads the client IP from Vercel's headers (`x-forwarded-for` / `x-real-ip`); without it every visitor shares one limit
- Never render user text as HTML (`dangerouslySetInnerHTML`), and escape any user value (name) placed into an HTML email
- Security headers, including the Content-Security-Policy, live in `vercel.json`. Adding a new outside host (fonts, images, scripts) means updating the CSP
- Photos: no upload without resizing first (that also strips GPS); deleting a project or image deletes its Blob files
- Emails go through `api/_lib/email.ts` only. Links in emails are built from `BETTER_AUTH_URL`, never from request headers, and tokens or links are never logged

## Quantities and Fractions

These are the easiest places to introduce bugs in this app. Follow them strictly.

- `qty` is a plain number. The unit comes from the fabric's `kind`: **precut = whole-number count of packs, yardage = yards**. Components have their own `unit` (`yards` | `precuts` | `each`)
- **Parse and format only through `src/lib/fractions.ts`.** `parseQty("1 1/2" | "1½" | "3/4" | "1.5")` → number or `null`; `formatQty(1.5)` → `"1 ½"`, rounded to the nearest ⅛. Never `parseFloat` a qty field or `toFixed` a yardage
- Show units in words Mom uses: "1 ½ yd", "2 Charm Packs", "1 zipper"
- Compare quantities with a small tolerance (`qtyEquals`, `isPositive` in `fractions.ts`) so ⅛ steps don't drift
- Spoken-for may exceed qty. Mark the row as short ("Short by ½ yd"; the UI never says "over-committed"); never block the assignment
- Still need = `max(0, needed − assigned)`. A partly covered component shows in both Still needed and Already have
- Finish project, deduction and automatic dates follow `PLAN.md` exactly; changes there need a test from the `PLAN.md` Verification scenario

## Dates

- Dates (`date_added`, `date_started`, `date_finished`) are `date` columns and `YYYY-MM-DD` strings everywhere in app code
- "Today" is the **browser's** local date (`localToday()` in `src/lib/dates.ts`), sent with the request. The server validates it but never computes today from its own clock (Vercel runs in UTC)
- Never `new Date('YYYY-MM-DD')` for display (parses as UTC midnight, shows the day before in the US). Format with the helpers in `src/lib/dates.ts` ("Mar 3", "Nov 12, 2025")

## Styling

- Plain CSS, no Tailwind or UI kit. Port the look from the prototype, don't copy its markup
- Before writing HTML, CSS or browser JS (sheets and dialogs, forms, tables, dark mode, animations, image loading), use the `modern-web-guidance` skill and prefer the platform feature it recommends over a library. The app must fully work on **both Android (Chrome) and iPhone (Safari)**: Mom has an Android, and family or friends may use iPhones. If a feature isn't supported on one of them, use the guide's fallback
- All colours, fonts and radii are CSS custom properties in `src/styles/tokens.css` (light on `:root`, dark under `prefers-color-scheme` and `[data-theme="dark"]`, exactly like the prototype). Never use raw hex values in components
- Global element styles in `src/styles/base.css`; component styles in a CSS Module next to the component (`StashCard.module.css`)
- Theme: Automatic / Light / Dark from `src/lib/theme.ts`, stored in localStorage, applied as `data-theme` on `<html>` before first paint (inline script in `index.html`)
- The "homemade" rules from `PLAN.md` (Look and feel): Young Serif headings, Atkinson Hyperlegible body at 17px, 6px corners, flat 1px borders, no soft shadows, glows or floating action buttons, sentence-case labels, no em dashes in wording
- Mobile first: design for 375px, then scale up. Bottom nav on phones, top tabs at ≥900px. Tap targets at least 44–48px
- Every change works in **both light and dark mode**
- Anything placed directly over a quilt photo background sits on a solid panel or pill
- Respect `prefers-reduced-motion` for every animation

## Writing for Mom

- Large, plain text. Short sentences. No jargon ("sync", "entity", "allocation" in the UI: say "assign fabric")
- Confirmations are in-page sheets (`ConfirmSheet`), never `alert` / `confirm` / `prompt`
- Errors say what happened and what to do next
- Empty states are friendly and offer the next action

## Accessibility

- Every input has a visible label (or `aria-label` for icon-only buttons: theme toggle, menu, delete)
- Everything works with the keyboard, with a visible focus ring
- Colour is never the only signal: short, still need and have also show text or an icon
- Use semantic elements (`button`, `nav`, `main`, `table` for the desktop stash, lists for cards) before ARIA
- Photos have alt text (caption, or "Photo of {project}")

## Environment Variables

- Server variables are read through `api/_lib/env.ts`, which validates them once with Zod. Don't read `process.env` elsewhere in `api/`. Standalone scripts (`scripts/*`, `db/seed.ts`) may read `process.env` directly
- Only `VITE_*` variables reach the browser. Never put a secret in a `VITE_*` variable

## File Organization

- Pages: `src/pages/[Page].tsx`
- Components: `src/components/[feature]/ComponentName.tsx` (shared ones like `ConfirmSheet`, `QtyInput` in `src/components/`)
- Hooks: `src/hooks/use[Name].ts`
- Lib/Utils: `src/lib/[utility].ts`
- Zod schemas: `src/lib/validations/[feature].ts` (shared by forms and `api/`)
- Types: `src/types/[feature].ts`
- Styles: `src/styles/tokens.css`, `src/styles/base.css`, CSS Modules beside components
- API: `api/[resource].ts`, shared server code in `api/_lib/`
- SQL: `db/migrations/NNN-name.sql`, seed in `db/seed.ts`
- Static images: `public/images/` (the quilt photos)

## Naming

- Components and pages: PascalCase (`StashCard.tsx`)
- Other files: camelCase, matching `PLAN.md` (`fractions.ts`, `projectTypes.ts`, `useFabrics.ts`); SQL files kebab-case
- Functions: camelCase
- Constants: SCREAMING_SNAKE_CASE
- Types/Interfaces: PascalCase (no prefix)

## Testing

- Unit tests use [Vitest](https://vitest.dev/) (`vitest.config.ts`, Node environment)
- Test `api/` handlers and utilities (`src/lib`, `api/_lib`) — not components; UI is covered by browser testing
- Co-locate tests next to the file they test as `name.test.ts` (`src/**/*.test.ts`, `api/_lib/**/*.test.ts`, `scripts/**/*.test.ts`)
- **Except the API handlers:** tests for `api/fabrics.ts` etc. go in `api/_tests/fabrics.test.ts`. Vercel turns every `.ts` file in `api/` whose name doesn't start with `_` into its own function, so `api/fabrics.test.ts` would be deployed as a function (and count against the plan's limit)
- Mock the boundaries with `vi.mock` (`api/_lib/db`, `api/_lib/auth`, `api/_lib/email`, `@vercel/blob`) — unit tests never hit the database or external services. The Finish transaction gets an extra test against a Neon `development` child branch when the spec says so
- Pin the clock with `vi.setSystemTime` in any test that depends on "today"
- `fractions.ts`, `filters.ts`, `projectTypes.ts` and the Finish logic must have thorough tests (see `PLAN.md` Verification)
- `npm test` runs once; `npm run test:watch` watches

## Code Quality

- No commented-out code unless specified
- No unused imports or variables
- Keep functions under 50 lines when possible
- `npm run lint`, `npm test` and `npm run build` must pass before committing
