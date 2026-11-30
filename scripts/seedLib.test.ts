import { describe, expect, it } from 'vitest'
import { seedRefusal } from './seedLib.js'

const DEV = 'ep-dev-123-pooler.us-east-2.aws.neon.tech'
const url = (host: string) => `postgresql://u:p@${host}/neondb?sslmode=require`

describe('seedRefusal', () => {
  it('allows the development host', () => {
    expect(seedRefusal({ DATABASE_URL: url(DEV), DEMO_SEED_HOST: DEV })).toBeNull()
    expect(seedRefusal({ DATABASE_URL: url(DEV), DEMO_SEED_HOST: ` ${DEV.toUpperCase()} `, NODE_ENV: 'development' })).toBeNull()
  })

  it.each([
    ['another host', { DATABASE_URL: url('ep-prod-999.us-east-2.aws.neon.tech'), DEMO_SEED_HOST: DEV }],
    ['a host that only starts the same', { DATABASE_URL: url(`${DEV}.evil.example`), DEMO_SEED_HOST: DEV }],
    ['no DEMO_SEED_HOST', { DATABASE_URL: url(DEV) }],
    ['an empty DEMO_SEED_HOST', { DATABASE_URL: url(DEV), DEMO_SEED_HOST: ' ' }],
    ['no DATABASE_URL', { DEMO_SEED_HOST: DEV }],
    ['a bad DATABASE_URL', { DATABASE_URL: 'nope', DEMO_SEED_HOST: DEV }],
    ['production', { DATABASE_URL: url(DEV), DEMO_SEED_HOST: DEV, NODE_ENV: 'production' }],
    ['a Vercel build', { DATABASE_URL: url(DEV), DEMO_SEED_HOST: DEV, VERCEL_ENV: 'preview' }],
  ])('refuses %s', (_label, env) => {
    expect(seedRefusal(env)).toEqual(expect.any(String))
  })
})
