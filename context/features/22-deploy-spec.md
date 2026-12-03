# Deploy to Vercel

## Overview

Put the app live on Vercel against the Neon `production` branch, with Google sign-in and Blob working, security headers, backups and "Download my stash", and install it on Mom's phone. Sign-up is open to anyone.

## Requirements

- GitHub repo (the user creates it and pushes `main`); Vercel project linked to it (Hobby). Production deploys from `main`.
- Build command `npm run vercel-build` = `npm run db:migrate && npm run build`, so pending migrations reach `production` before the new code goes live; a failed migration fails the build. On Preview builds `migrate.ts` skips (spec 03 guard); confirm in a Preview build log that it printed "skipped".
- Production environment variables set by the user in Vercel only (never in `.env`): Neon `production` `DATABASE_URL` / `DATABASE_URL_UNPOOLED`, its own `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` = the live address, Google client id/secret, `BLOB_STORE_ID` and `BLOB_WEBHOOK_PUBLIC_KEY` (added by connecting the private store to the project; the functions sign in with Vercel's OIDC token, no read-write token), `ALLOWED_EMAILS` left empty (sign-up is open), `RESEND_API_KEY` and `EMAIL_FROM` on the verified domain. Secrets marked Sensitive. `DEMO_SEED_HOST` never set.
- Better Auth `trustedOrigins` includes the live origin.
- **Resend sending domain**: the user adds a domain they own in Resend and its DNS records (SPF/DKIM), then `EMAIL_FROM` = an address on it (e.g. `Quilt My Stash <hello@…>`). Without this, reset emails only reach the Resend account owner, not Mom.
- Google OAuth client: live origin and `https://<domain>/api/auth/callback/google`.
- `vercel.json` security headers: the `Content-Security-Policy` from `context/project-overview.md` (Deploying), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`; `sw.js` not cached. The inline theme script in `index.html` is allowed by its hash (computed at build, or a fixed hash checked by a test so editing the script can't silently break it). Check the browser console on both phones for CSP errors (fonts, Blob photos, uploads, Google sign-in redirect).
- Check the Hobby plan's current function limits against the number of files in `api/`; merge small functions if needed.
- **Resend sending domain is required before launch**: with sign-up open and email verification on, nobody but the Resend account owner can finish an email sign-up until the domain is verified.
- **Email cap** (from the spec 06 auth audit): Better Auth only rate limits per IP, so with open sign-up anyone can make the app email any address (sign-up, sign-in to an unconfirmed account, "Send it again", forgot password). That could flood someone's inbox, get the domain marked as spam, and use up the Resend quota so Mom's real emails quietly stop. Before launch, cap sends in `sendEmail()` (`api/_lib/email.ts`):
  - A new migration adds a small `email_sends` table (`id`, `recipient` lowercased, `kind` 'verify' | 'reset', `created_at`, index on `(recipient, created_at)` and on `created_at`).
  - Before sending, count in the same query: at most ~5 emails to one address per hour and ~10 per day, and an overall daily cap set below the Resend plan's daily limit (check the current plan). Over a cap → skip the send and log `Email not sent (cap reached)` with the subject only (no address, link or token).
  - The reply to the user never changes (it already doesn't reveal whether a send worked); the sends happen in the background, so the check adds no visible delay.
  - Old rows are deleted as part of the check (anything older than a day), so the table stays tiny.
  - Tests with the database mocked: under the caps sends, per-address and overall caps skip and log, addresses are compared lowercased.
- **Backups**:
  - Neon: turn on a daily snapshot schedule for the `production` branch (the user approves it; check what the current plan allows), and note the point-in-time restore window.
  - "Download my stash" in the Menu: builds a CSV of her fabric (one row per fabric, the stash table's columns, categories joined with commas, quantities as fractions) and a second CSV of projects and their items, in the browser from the data the app already loads (no new function). Saved with a Blob download link; works in Chrome on Android and Safari on iPhone. Pure `toCsv(rows)` in `src/lib/csv.ts` with tests (quotes, commas, line breaks in notes, and a leading `=`, `+`, `-` or `@` escaped so a spreadsheet doesn't run it as a formula).
  - Write the restore steps (Neon snapshot restore, point-in-time restore) in `context/project-overview.md` (Deploying).
- **From the 2026-12-02 code scan**:
  - CSP specifics: Google Fonts in `style-src` / `font-src` **and** `connect-src` (the service worker fetches them, `vite.config.ts`), the Blob upload host in `connect-src`; `img-src 'self' data: blob:` is enough (photos come from `/api/images`). Test in a Preview deployment with the console open: sign-in, a photo upload, the installed app and offline.
  - One canonical address: writes are refused unless `Origin` equals `BETTER_AUTH_URL` exactly, so pick one live domain and redirect the others (`*.vercel.app`, `www`) to it in Vercel Domains; set `BETTER_AUTH_URL` per environment (previews too).
  - `api/_lib/env.ts` now refuses to start in production (`VERCEL_ENV=production`) without `RESEND_API_KEY`, a non-default `EMAIL_FROM` and `BLOB_STORE_ID`: set them before the first production deploy.
  - Keep `docs/audit-results/` out of a public repo (`.gitignore` it, or keep the repo private).
- Fill in the "Deploying" section of `context/project-overview.md` (live address, build, variables, Google, Blob, preview deployments need their own Neon branch).

## Key Gotchas

- Never touch the Neon `production` branch from here except through `db:migrate` in the Vercel build. See `CLAUDE.md`.
- The user enters every secret themself.

## Testing

1. Live: `/api/fabrics` 401 signed out (`/api/health` was removed before launch), `/stash` → `/signin`.
2. Sign up with a new email: the confirm email arrives (not in spam), and sign-in works only after confirming. Google sign-in. Response headers include the CSP, and no page shows CSP errors in the console. "Download my stash" opens in a spreadsheet with the right rows. A password reset email arrives at Mom's address (not in spam) and the link works on the live site. Requesting a reset 6 times in an hour for one address sends only 5 emails.
3. Add fabric, a project, a photo; finish a test project; then delete the test data.
   - **Photos were never tested for real in development** (the Blob store is connected to Production and Preview only; decided 2026-12-02 not to connect Development). Check them here, on the deployed site: a large phone photo is stored under ~500 KB and the right way up, with no location data; "Set as main photo" shows on the card; the finished photo becomes the main photo; deleting a photo removes its file (Storage → the store's file browser) and deleting a project removes its folder; a 31st photo gets the plain limit message. Then run `auth-auditor` on `api/upload.ts`.
4. Install on **both** phones: Mom's Android in Chrome (Install app, or ⋮ → Install app) and an iPhone in Safari (Share → Add to Home Screen). On each, the icon is on the home screen, it opens standalone at `/stash` and stays signed in after closing.
