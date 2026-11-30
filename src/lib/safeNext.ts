/** Where to go after signing in when there's no usable `next`. */
export const DEFAULT_AFTER_SIGN_IN = '/stash'

/**
 * The `?next=` path to return to after signing in, only if it's a path on this site.
 * Anything else (another site, `//evil.com`, `javascript:`, backslash tricks) gives `/stash`.
 */
export function safeNext(next: string | null | undefined): string {
  if (!next || next.length > 2000) return DEFAULT_AFTER_SIGN_IN
  // Must be a single-slash path; browsers treat `\` like `/`, so `/\evil.com` is another site too.
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return DEFAULT_AFTER_SIGN_IN
  // Control characters (tabs, newlines) are stripped by URL parsing and can hide a second slash.
  if ([...next].some((ch) => ch.charCodeAt(0) < 0x20 || ch.charCodeAt(0) === 0x7f)) return DEFAULT_AFTER_SIGN_IN
  try {
    const base = 'https://app.invalid'
    const url = new URL(next, base)
    if (url.origin !== base) return DEFAULT_AFTER_SIGN_IN
    // Never bounce back into the sign-in pages.
    if (['/signin', '/signup'].includes(url.pathname)) return DEFAULT_AFTER_SIGN_IN
    return url.pathname + url.search + url.hash
  } catch {
    return DEFAULT_AFTER_SIGN_IN
  }
}

/** `/signin?next=…` for the page the visitor was trying to open. */
export function signInPathFor(path: string): string {
  return `/signin?next=${encodeURIComponent(path)}`
}
