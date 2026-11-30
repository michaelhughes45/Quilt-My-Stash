# Auth: Google and Allowed Emails

## Overview

"Continue with Google", linking Google to an existing account with the same email, and the optional `ALLOWED_EMAILS` lock-down.

## Requirements

- The user creates a Google Cloud OAuth client (walk them through it): authorized origin `http://localhost:3000`, redirect `http://localhost:3000/api/auth/callback/google`. They paste `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` into `.env` themself.
- Better Auth `socialProviders.google`; `account.accountLinking.enabled: true` so a Google sign-in with the same email reaches the same account. Current Better Auth only links when the existing account's email is confirmed (`requireLocalEmailVerified`, on by default). Keep that default and **never** set `trustedProviders`. Password accounts get confirmed emails in spec 06, so until then a Google sign-in with the same email as a password account is refused with "account not linked"; show a plain message ("Sign in with your password first. After you confirm your email, Google will work too."). Record the installed version's behaviour in the History entry.
- `ALLOWED_EMAILS` (comma-separated, trimmed, case-insensitive). Sign-up is open in production, so this stays empty there; it's kept as an optional lock-down. When set, a database hook (`databaseHooks.user.create.before` or the current equivalent) refuses any other email on **both** email sign-up and first Google sign-in. Empty or unset = anyone. Pure `isEmailAllowed(email, list)` in `api/_lib/allowlist.ts` with tests.
- A plain message on `/signin` / `/signup` when refused: "This app is private. Ask Mom's helper to add your email."
- `GoogleButton` (big, outlined, Google "G") and an "or" divider above the email form on both pages, as in the prototype. OAuth errors come back to `/signin` with a friendly message.

## Files to Create / Modify

1. `api/_lib/auth.ts`, `api/_lib/allowlist.ts` (+ test), `api/_lib/env.ts`
2. `src/components/auth/GoogleButton.tsx`, `src/components/auth/OrDivider.tsx`, `src/pages/SignIn.tsx`, `src/pages/SignUp.tsx`
3. `src/lib/authErrors.ts` (+ test): error code → plain message
4. `.env.example`

## Key Gotchas

- Never type or handle the user's Google credentials; they sign in themselves.
- Account linking must not let a Google sign-in take over a password account whose email was never proven, if the installed Better Auth allows that.

## Testing

1. Google sign-in creates an account and lands on `/stash`.
2. Unconfirmed password account + Google with the same email → not linked, plain message. (Confirmed account + Google → same account is tested in spec 06.)
3. With `ALLOWED_EMAILS` set, an unlisted email is refused on both paths; listed emails work.
4. `npm test`, `npm run build` pass.
