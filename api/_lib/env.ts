import { z } from 'zod'

/** Treat `FOO=` (empty in .env) the same as not set. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), schema.optional())

export const DEFAULT_EMAIL_FROM = 'Quilt My Stash <onboarding@resend.dev>'

const postgresUrl = z.string().regex(/^postgres(ql)?:\/\//, 'must be a postgres:// connection string')

/**
 * Every server variable from project-overview.md. Later specs make theirs required when they
 * start using them.
 */
export const envSchema = z.object({
  DATABASE_URL: postgresUrl,
  DATABASE_URL_UNPOOLED: optional(postgresUrl),
  DEMO_SEED_HOST: optional(z.string()),

  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  GOOGLE_CLIENT_ID: optional(z.string()),
  GOOGLE_CLIENT_SECRET: optional(z.string()),
  ALLOWED_EMAILS: optional(z.string()).transform((v) =>
    (v ?? '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  ),

  // Missing key = emails fail (and are logged); everything else still works.
  RESEND_API_KEY: optional(z.string()),
  // onboarding@resend.dev only delivers to the Resend account owner. Production uses a verified domain.
  EMAIL_FROM: optional(z.string()).transform((v) => v ?? DEFAULT_EMAIL_FROM),

  // Photos (Vercel Blob, private store). The SDK signs in with Vercel's short-lived OIDC token
  // (VERCEL_OIDC_TOKEN locally; given to each request on Vercel), so no long-lived secret is kept.
  // Missing store id = photos are switched off.
  BLOB_STORE_ID: optional(z.string()),
  // Public key for the upload-finished callback; the SDK wants it even though we don't use one.
  BLOB_WEBHOOK_PUBLIC_KEY: optional(z.string()),
})

export type Env = z.infer<typeof envSchema>

/** Parses an environment object; throws naming the bad variables (never their values). */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source)
  if (!result.success) {
    const names = result.error.issues.map((i) => i.path.join('.')).join(', ')
    throw new Error(`Invalid or missing server environment variables: ${names}`)
  }
  const missing = source.VERCEL_ENV === 'production' ? missingInProduction(result.data) : []
  if (missing.length) {
    throw new Error(`Missing server environment variables for production: ${missing.join(', ')}`)
  }
  return result.data
}

/**
 * Settings that are optional locally but required on the live site. Without them sign-up still
 * says "Check your email" and nothing arrives, or photos are quietly off, so the deploy fails
 * loudly instead.
 */
function missingInProduction(env: Env): string[] {
  const missing: string[] = []
  if (!env.RESEND_API_KEY) missing.push('RESEND_API_KEY')
  // The default sender only delivers to the Resend account owner.
  if (env.EMAIL_FROM === DEFAULT_EMAIL_FROM) missing.push('EMAIL_FROM (a verified domain)')
  if (!env.BLOB_STORE_ID) missing.push('BLOB_STORE_ID')
  return missing
}

let cached: Env | undefined

/** The validated server environment, parsed once per instance. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env)
  return cached
}
