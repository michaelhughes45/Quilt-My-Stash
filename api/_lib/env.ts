import { z } from 'zod'

/** Treat `FOO=` (empty in .env) the same as not set. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), schema.optional())

const postgresUrl = z.string().regex(/^postgres(ql)?:\/\//, 'must be a postgres:// connection string')

/**
 * Every server variable from project-overview.md. Later specs make theirs required when they
 * start using them.
 */
export const envSchema = z.object({
  DATABASE_URL: postgresUrl,
  DATABASE_URL_UNPOOLED: optional(postgresUrl),
  DEMO_SEED_HOST: optional(z.string()),

  BETTER_AUTH_SECRET: optional(z.string().min(32)),
  BETTER_AUTH_URL: optional(z.url()),
  GOOGLE_CLIENT_ID: optional(z.string()),
  GOOGLE_CLIENT_SECRET: optional(z.string()),
  ALLOWED_EMAILS: optional(z.string()).transform((v) =>
    (v ?? '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  ),

  RESEND_API_KEY: optional(z.string()),
  EMAIL_FROM: optional(z.string()),

  BLOB_READ_WRITE_TOKEN: optional(z.string()),
})

export type Env = z.infer<typeof envSchema>

/** Parses an environment object; throws naming the bad variables (never their values). */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source)
  if (!result.success) {
    const names = result.error.issues.map((i) => i.path.join('.')).join(', ')
    throw new Error(`Invalid or missing server environment variables: ${names}`)
  }
  return result.data
}

let cached: Env | undefined

/** The validated server environment, parsed once per instance. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env)
  return cached
}
