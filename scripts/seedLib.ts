/**
 * Why `npm run db:seed` must not run here, or null when it may. It only ever runs against the
 * development database: the host of DATABASE_URL must equal DEMO_SEED_HOST, outside production.
 */
export function seedRefusal(env: Record<string, string | undefined>): string | null {
  if (env.NODE_ENV === 'production') return 'The seed never runs with NODE_ENV=production.'
  if (env.VERCEL_ENV) return 'The seed never runs on Vercel.'
  const expected = env.DEMO_SEED_HOST?.trim()
  if (!expected) return 'DEMO_SEED_HOST is not set. Set it to the host of the development DATABASE_URL.'
  if (!env.DATABASE_URL) return 'DATABASE_URL is not set.'
  let host: string
  try {
    host = new URL(env.DATABASE_URL).hostname
  } catch {
    return 'DATABASE_URL is not a valid connection string.'
  }
  if (host.toLowerCase() !== expected.toLowerCase()) {
    return `DATABASE_URL points at ${host}, not DEMO_SEED_HOST. Refusing to seed.`
  }
  return null
}
