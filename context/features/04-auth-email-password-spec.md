# Auth: Email and Password

## Overview

Better Auth mounted in a Vercel function with its tables in Neon, email/password sign-up and sign-in, `requireUser()` for every API function, and the sign-in / sign-up pages and route guard from the prototype.

## Requirements

- Better Auth server config in `api/_lib/auth.ts`: database = the shared `Pool` from `db.ts`, `secret` / `baseURL` from `env.ts`, `emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128 }`, long sessions (e.g. `expiresIn` 60 days, `updateAge` 1 day) so the home-screen app stays signed in, rate limiting on with database storage.
  - Rate limiting keys on the real client IP: set the IP header option (`advanced.ipAddress.ipAddressHeaders` or the installed version's equivalent) to Vercel's `x-forwarded-for` / `x-real-ip`. Otherwise every visitor shares one limit.
  - Session cookie cache on (`session.cookieCache`, about 5 minutes) so `requireUser()` doesn't query the database on every request. Cookies `httpOnly`, `secure` outside localhost, `SameSite=Lax`.
  - Email verification is added in spec 06; until then, development sign-ups work without it.
- Generate the Better Auth tables with the Better Auth CLI as SQL and save them as `db/migrations/002-auth.sql`; apply to `development`.
- `api/auth/[...all].ts`: Better Auth's Node handler for every method. Vercel's docs only document catch-all files for frameworks; for plain functions check that `/api/auth/sign-in/email` and `/api/auth/callback/google` reach it under `vercel dev`. If not, add a `vercel.json` rewrite (`/api/auth/:path*` → the handler) and record it in the History entry.
- `requireUser(req)` in `api/_lib/auth.ts`: reads the session from the request headers, returns `{ id, email, name }` or throws a 401 handled by `http.ts`.
- `api/me.ts` (GET) returns the signed-in user; used to prove `requireUser`.
- `src/lib/authClient.ts`: Better Auth React client (`useSession`, `signIn.email`, `signUp.email`, `signOut`).
- `/signin` and `/signup` pages from the prototype's `pageAuth`: big email + password form (Google button comes in spec 05), plain error text, link between the two pages, quilt photo background.
- `RequireAuth` wraps every app route: while loading show a calm placeholder; signed out → `/signin?next=<path>`; after sign-in go to `next` if it's a same-origin path, else `/stash`. Signed-in users visiting `/signin`, `/signup` or `/` go to `/stash`.
- Temporary "Sign out" button on the `/stash` placeholder.

## Files to Create / Modify

1. `api/_lib/auth.ts` (+ test for `requireUser` with a mocked session), `api/auth/[...all].ts`, `api/me.ts`
2. `db/migrations/002-auth.sql`
3. `src/lib/authClient.ts`, `src/components/RequireAuth.tsx`, `src/lib/safeNext.ts` (+ test), `src/pages/SignIn.tsx`, `src/pages/SignUp.tsx`
4. `src/lib/validations/auth.ts` (email, password 8–128, name)

## Key Gotchas

- Better Auth's Vercel/Node integration and CLI change often; check the installed version's docs with Context7.
- `BETTER_AUTH_URL` is `http://localhost:3000` under `vercel dev`.
- Error messages must not reveal whether an email has an account beyond what Better Auth already returns.

## Testing

1. Sign up, sign out, sign back in under `vercel dev`; reload keeps the session.
2. Signed out: `/api/me` → 401, `/stash` → `/signin?next=%2Fstash`, then back to `/stash` after sign-in.
3. 375px, light and dark: forms readable, buttons ≥ 48px, matches the prototype.
4. `npm test`, `npm run build` pass.
