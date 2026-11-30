import { beforeEach, describe, expect, it, vi } from 'vitest'

const send = vi.fn()
const env = {
  RESEND_API_KEY: 're_test' as string | undefined,
  EMAIL_FROM: 'Quilt My Stash <onboarding@resend.dev>',
}

vi.mock('resend', () => ({
  Resend: class {
    emails = { send }
  },
}))
vi.mock('./env.js', () => ({ getEnv: () => env }))

const { escapeHtml, linkEmail, sendEmail, sendPasswordResetEmail, sendVerificationEmail } = await import('./email.js')

const URL_WITH_TOKEN = 'http://localhost:3000/api/auth/reset-password/SECRET123?callbackURL=%2Freset-password&x=1'
const mom = { email: 'mom@example.com', name: 'Mom' }

beforeEach(() => {
  send.mockReset()
  env.RESEND_API_KEY = 're_test'
})

describe('escapeHtml', () => {
  it('escapes the characters that matter in text and attributes', () => {
    expect(escapeHtml(`<b>"Jo" & 'Al'</b>`)).toBe('&lt;b&gt;&quot;Jo&quot; &amp; &#39;Al&#39;&lt;/b&gt;')
  })
})

describe('linkEmail', () => {
  const build = (name: string) =>
    linkEmail({ email: 'a@example.com', name }, { subject: 'S', heading: 'H', paragraphs: ['One.'], button: 'Go', url: URL_WITH_TOKEN })

  it('escapes the name in the HTML version only', () => {
    const { html, text } = build('<img src=x onerror=alert(1)>')
    expect(html).not.toContain('<img')
    expect(html).toContain('Hi &lt;img src=x onerror=alert(1)&gt;,')
    expect(text).toContain('Hi <img src=x onerror=alert(1)>,')
  })

  it('puts the link in the button and as plain text, with & escaped in HTML', () => {
    const { html, text } = build('Mom')
    expect(html).toContain('href="http://localhost:3000/api/auth/reset-password/SECRET123?callbackURL=%2Freset-password&amp;x=1"')
    expect(html.match(/SECRET123/g)).toHaveLength(3)
    expect(text).toContain(`Go:\n${URL_WITH_TOKEN}`)
  })

  it('says a plain "Hi," when the name is blank', () => {
    expect(build('  ').text.startsWith('Hi,\n')).toBe(true)
  })
})

describe('sendEmail', () => {
  const message = { to: 'mom@example.com', subject: 'Hello', text: `t ${URL_WITH_TOKEN}`, html: `h ${URL_WITH_TOKEN}` }

  it('sends from EMAIL_FROM and returns true', async () => {
    send.mockResolvedValue({ data: { id: 'e1' }, error: null })
    await expect(sendEmail(message)).resolves.toBe(true)
    expect(send).toHaveBeenCalledWith({ from: env.EMAIL_FROM, ...message })
  })

  it('returns false without a key and never calls Resend', async () => {
    env.RESEND_API_KEY = undefined
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(sendEmail(message)).resolves.toBe(false)
    expect(send).not.toHaveBeenCalled()
    expect(log).toHaveBeenCalledOnce()
  })

  it.each([
    ['an error reply', () => send.mockResolvedValue({ data: null, error: { name: 'validation_error', statusCode: 403, message: 'nope' } })],
    ['a thrown error', () => send.mockRejectedValue(new Error(`failed ${URL_WITH_TOKEN}`))],
  ])('logs %s without the address, link or token, and returns false', async (_label, fail) => {
    fail()
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(sendEmail(message)).resolves.toBe(false)
    const logged = log.mock.calls.flat().join(' ')
    expect(logged).toContain('Hello')
    expect(logged).not.toContain('SECRET123')
    expect(logged).not.toContain('mom@example.com')
  })
})

describe('the two emails', () => {
  beforeEach(() => send.mockResolvedValue({ data: { id: 'e1' }, error: null }))

  it('password reset: subject, copy and link', async () => {
    await sendPasswordResetEmail(mom, URL_WITH_TOKEN)
    const sent = send.mock.calls[0]?.[0]
    expect(sent.to).toBe('mom@example.com')
    expect(sent.subject).toBe('Reset your Quilt My Stash password')
    expect(sent.text).toContain('Someone asked to reset the password for this email. If it was you, tap the button below. The link works for 1 hour.')
    expect(sent.text).toContain('If it wasn’t you, you can ignore this email.')
    expect(sent.text).toContain(URL_WITH_TOKEN)
  })

  it('confirm email: subject, copy and link', async () => {
    await sendVerificationEmail(mom, 'http://localhost:3000/api/auth/verify-email?token=abc')
    const sent = send.mock.calls[0]?.[0]
    expect(sent.subject).toBe('Confirm your email for Quilt My Stash')
    expect(sent.text).toContain('Tap the button below to finish signing up.')
    expect(sent.text).toContain('If you didn’t sign up, you can ignore this email.')
    expect(sent.html).toContain('verify-email?token=abc')
  })
})
