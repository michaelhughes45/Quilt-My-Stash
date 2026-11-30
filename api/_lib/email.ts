import { Resend } from 'resend'
import { getEnv } from './env.js'

export interface EmailMessage {
  to: string
  subject: string
  text: string
  html: string
}

/** The parts of a Better Auth user an email needs. */
export interface EmailUser {
  email: string
  name: string
}

/** Escapes text placed into the HTML version of an email (names, links in attributes). */
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/**
 * Sends one email through Resend. Never throws: a failure is logged (without the address, link
 * or token) and returns `false`, so a broken email can't tell anyone whether an account exists.
 * The client is created per send, so a missing `RESEND_API_KEY` only fails sends.
 */
export async function sendEmail(message: EmailMessage): Promise<boolean> {
  const env = getEnv()
  if (!env.RESEND_API_KEY) {
    console.error(`Email not sent (“${message.subject}”): RESEND_API_KEY is not set.`)
    return false
  }
  try {
    const resend = new Resend(env.RESEND_API_KEY)
    const { error } = await resend.emails.send({ from: env.EMAIL_FROM, ...message })
    if (!error) return true
    console.error(`Email not sent (“${message.subject}”): ${error.name} ${error.statusCode ?? ''} ${error.message}`)
  } catch (e) {
    console.error(`Email not sent (“${message.subject}”): ${e instanceof Error ? e.name : 'unknown error'}`)
  }
  return false
}

interface LinkEmail {
  subject: string
  heading: string
  paragraphs: string[]
  button: string
  url: string
}

/** Builds the plain text and HTML versions: a greeting, the paragraphs, one big button and the plain URL. */
export function linkEmail(user: EmailUser, { subject, heading, paragraphs, button, url }: LinkEmail) {
  const greeting = user.name.trim() ? `Hi ${user.name.trim()},` : 'Hi,'
  const text = [greeting, '', ...paragraphs, '', `${button}:`, url, '', 'Quilt My Stash'].join('\n')
  const href = escapeHtml(url)
  const p = (body: string) => `<p style="margin:0 0 16px;font-size:18px;line-height:1.5">${body}</p>`
  const html = `<!doctype html>
<html><body style="margin:0;padding:24px 16px;background:#F5F0E6;color:#2A2420;font-family:Verdana,Arial,sans-serif">
<div style="max-width:520px;margin:0 auto;background:#FFFDF8;border:1px solid #D8CCB8;border-radius:6px;padding:24px">
<h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:26px;font-weight:normal">${escapeHtml(heading)}</h1>
${p(escapeHtml(greeting))}
${paragraphs.map((t) => p(escapeHtml(t))).join('\n')}
<p style="margin:24px 0"><a href="${href}" style="display:inline-block;background:#2F5D50;color:#ffffff;font-size:20px;font-weight:bold;text-decoration:none;padding:16px 28px;border-radius:6px">${escapeHtml(button)}</a></p>
${p('If the button doesn’t work, copy this link into your browser:')}
<p style="margin:0 0 16px;font-size:15px;word-break:break-all"><a href="${href}" style="color:#2F5D50">${href}</a></p>
<p style="margin:24px 0 0;color:#665B51;font-size:15px">Quilt My Stash</p>
</div>
</body></html>`
  return { subject, text, html }
}

/** "Forgot your password?" email. `url` is built from `BETTER_AUTH_URL` (see authLinks.ts). */
export function sendPasswordResetEmail(user: EmailUser, url: string): Promise<boolean> {
  return sendEmail({
    to: user.email,
    ...linkEmail(user, {
      subject: 'Reset your Quilt My Stash password',
      heading: 'Reset your password',
      paragraphs: [
        'Someone asked to reset the password for this email. If it was you, tap the button below. The link works for 1 hour.',
        'If it wasn’t you, you can ignore this email.',
      ],
      button: 'Choose a new password',
      url,
    }),
  })
}

/** The confirm-your-email message sent after email sign-up (and on sign-in to an unconfirmed account). */
export function sendVerificationEmail(user: EmailUser, url: string): Promise<boolean> {
  return sendEmail({
    to: user.email,
    ...linkEmail(user, {
      subject: 'Confirm your email for Quilt My Stash',
      heading: 'Confirm your email',
      paragraphs: [
        'Tap the button below to finish signing up. The link works for 24 hours.',
        'If you didn’t sign up, you can ignore this email.',
      ],
      button: 'Confirm my email',
      url,
    }),
  })
}
