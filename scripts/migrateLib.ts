/** Pure helpers for scripts/migrate.ts (kept separate so tests import them without running it). */

/**
 * False on any Vercel build that isn't Production, so a Preview build can never change the
 * production database even if its variables are shared by mistake. Locally (`VERCEL` unset) true.
 */
export function shouldMigrate(env: Record<string, string | undefined>): boolean {
  if (!env.VERCEL) return true
  return env.VERCEL_ENV === 'production'
}

/** Migration files not yet recorded, in name order. Only `NNN-name.sql` files count. */
export function pendingMigrations(files: readonly string[], applied: Iterable<string>): string[] {
  const done = new Set(applied)
  return files
    .filter((f) => /^\d{3}-[a-z0-9-]+\.sql$/.test(f) && !done.has(f))
    .sort()
}
