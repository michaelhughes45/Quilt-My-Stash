# Auth: Email Verification and Password Reset

## Overview

Emails sent with Resend for two things: **confirming the email** of a new email/password account (required before it can sign in), and **"Forgot your password?"**. Includes the `/check-email`, forgot and reset pages. Sign-up is open to anyone, so verification stops someone from claiming another person's email address, and it lets Google link to a password account safely (spec 05).

## Requirements

- **Resend**: the user creates a Resend account and API key and pastes `RESEND_API_KEY` into `.env` themself. `EMAIL_FROM` defaults to `Quilt My Stash <onboarding@resend.dev>` for development.
- `api/_lib/email.ts`: `sendEmail({ to, subject, text, html })` through the Resend SDK, client created per send so a missing key only fails sends. Logs failures without the link or token. `sendPasswordResetEmail(user, url)` with plain, friendly copy for Mom:
  - Subject "Reset your Quilt My Stash password"
  - "Someone asked to reset the password for this email. If it was you, tap the button below. The link works for 1 hour. If it wasn't you, you can ignore this email."
  - One big button-style link, plus the plain URL underneath; text version too.
- `sendVerificationEmail(user, url)`: subject "Confirm your email for Quilt My Stash", "Tap the button below to finish signing up. If you didn't sign up, you can ignore this email.", same big button + plain URL + text version. The user's name is HTML-escaped in the HTML version.
- **Email verification** (`api/_lib/auth.ts`): `emailAndPassword.requireEmailVerification: true`, `emailVerification.sendOnSignUp: true`, `sendVerificationEmail` → `sendVerificationEmail` above (in the background, like reset), `autoSignInAfterVerification: true`, callback URL `/stash`, token valid 24 hours. Check option names in the installed version with Context7.
  - Check whether a completed password reset marks the email as verified in the installed version (it proves ownership). If it doesn't, leave it; record what happens in the History entry.
  - The seed's demo user is created with `emailVerified: true`.
- Better Auth (`api/_lib/auth.ts`): `emailAndPassword.sendResetPassword` → `sendPasswordResetEmail`, `resetPasswordTokenExpiresIn: 3600`, `revokeSessionsOnPasswordReset: true`. The reset link points at `${BETTER_AUTH_URL}/reset-password`, never a host taken from the request.
- The forgot-password request must not reveal whether an account exists, by message or by timing: send the email in the background (Better Auth's background-task option with `waitUntil` from `@vercel/functions`, or the installed version's equivalent).
- Rate limiting (from spec 04) covers the forgot-password, reset and resend-verification endpoints.
- **Pages** (same look as sign-in, navy quilt photo, big fields and buttons):
  - `/check-email`: shown after email sign-up, and when signing in to an unconfirmed account. "We've sent a link to confirm your email. Tap it to finish signing up. Check your spam folder too." plus a "Send it again" button (disabled for 60 seconds after each send, "Sent" shown) and "Back to sign in". Match the prototype's `pageCheckEmail` (`#check-email`), minus its "Pretend I tapped the link" button.
  - An old or bad confirm link → `/signin` with "That link has expired. Sign in and we'll send a new one."
  - `/signin` gains a "Forgot your password?" link under the password field.
  - `/forgot-password`: email field, "Send me a link". Always shows the same message afterwards: "If that email has an account, we've sent a link to reset your password. Check your inbox, and your spam folder." with a "Back to sign in" link.
  - `/reset-password?token=…`: new password and confirm (8–128, must match, show/hide button), "Save new password". Success → `/signin?reset=1`, which shows "Your password is changed. Sign in with your new password." A missing, invalid, expired or used token shows "This link has expired or was already used." with a button to request a new one.
- Zod: `forgotPasswordSchema`, `resetPasswordSchema` in `src/lib/validations/auth.ts`.
- Add the routes to `RequireAuth`'s public list.

## Files to Create / Modify

1. `api/_lib/email.ts` (+ test, Resend mocked), `api/_lib/auth.ts`, `api/_lib/env.ts`
2. `src/pages/CheckEmail.tsx`, `src/pages/ForgotPassword.tsx`, `src/pages/ResetPassword.tsx`, `src/pages/SignIn.tsx`, `src/pages/SignUp.tsx`, `src/App.tsx`, `db/seed.ts` (demo user verified, once spec 09 exists)
3. `src/lib/validations/auth.ts` (+ tests), `src/lib/authErrors.ts` (reset error codes → plain messages)
4. `.env.example` (`RESEND_API_KEY`, `EMAIL_FROM`)

## Key Gotchas

- `onboarding@resend.dev` only delivers to the Resend account owner's own address. That's fine for testing, but **confirm and reset emails to Mom (or anyone else) need a verified sending domain**: without it nobody else can finish signing up with email and password in Resend (set up in spec 22, `EMAIL_FROM` changed there).
- A Google-only account has no password. Check what the installed Better Auth does when one requests a reset (sends a link that sets a password, or nothing) and make sure it's safe either way; record it in the History entry.
- Check Better Auth's current option names with Context7 (`sendResetPassword`, the client's request-reset method, background tasks).

## Testing

1. Sign up with the owner's address: `/check-email` shows, sign-in is refused until the link is used, the link signs in and lands on `/stash`. "Send it again" works and is rate limited. An expired confirm link shows the plain message.
2. Confirmed password account + Google with the same email → same account (same data). An unconfirmed one is never linked.
3. Under `vercel dev` with a real `RESEND_API_KEY`: request a reset for the owner's address, open the link, set a new password, sign in with it; the old password fails; other signed-in devices are signed out.
4. Unknown email → same message, no email, similar response time.
5. Reused and expired links → the "expired" message; bogus token too.
6. 375px, light and dark; keyboard only.
7. `npm test`, `npm run build` pass. Run `auth-auditor` before completing.
