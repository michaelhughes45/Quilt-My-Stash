/**
 * npm run db:seed (development only): creates or reuses the demo user (src/lib/demoUser.ts) with
 * a confirmed email, then replaces their categories and fabrics with the prototype's sample
 * stash. Safe to re-run. Refuses unless DATABASE_URL's host is DEMO_SEED_HOST.
 */
import { loadLocalEnv } from '../scripts/loadEnv.js'
import { seedRefusal } from '../scripts/seedLib.js'
import { DEMO_USER } from '../src/lib/demoUser.js'
import { fabricSchema } from '../src/lib/validations/fabrics.js'
import { SEED_CATEGORIES, SEED_FABRICS } from './seedData.js'

loadLocalEnv()
const refusal = seedRefusal(process.env)
if (refusal) {
  console.error(refusal)
  process.exit(1)
}

// Imported after the checks: auth.ts reads the environment as soon as it loads.
const { auth } = await import('../api/_lib/auth.js')
const { getPool, transaction } = await import('../api/_lib/db.js')
const { createFabric, resolveCategories } = await import('../api/_lib/fabricQueries.js')

/**
 * Made through Better Auth's own adapter (not the sign-up endpoint, which would email a confirm
 * link to a made-up address). The email is marked confirmed and the password reset each run.
 */
async function demoUserId(): Promise<string> {
  const ctx = await auth.$context
  const hash = await ctx.password.hash(DEMO_USER.password)
  const existing = await ctx.internalAdapter.findUserByEmail(DEMO_USER.email, { includeAccounts: true })
  if (existing) {
    const { user, accounts } = existing
    if (!user.emailVerified) await ctx.internalAdapter.updateUser(user.id, { emailVerified: true })
    if (accounts.some((a) => a.providerId === 'credential')) {
      await ctx.internalAdapter.updatePassword(user.id, hash)
    } else {
      await ctx.internalAdapter.linkAccount({ userId: user.id, providerId: 'credential', accountId: user.id, password: hash })
    }
    return user.id
  }
  const user = await ctx.internalAdapter.createUser(
    { email: DEMO_USER.email, name: DEMO_USER.name, emailVerified: true },
    { method: 'admin' },
  )
  await ctx.internalAdapter.linkAccount({ userId: user.id, providerId: 'credential', accountId: user.id, password: hash })
  return user.id
}

async function main(): Promise<void> {
  const userId = await demoUserId()
  const fabrics = SEED_FABRICS.map((f) => fabricSchema.parse(f))
  const count = await transaction(async (db) => {
    await db('delete from fabrics where user_id = $1', [userId])
    await db('delete from categories where user_id = $1', [userId])
    await resolveCategories(db, userId, SEED_CATEGORIES)
    for (const fabric of fabrics) {
      if (!fabric.dateAdded) throw new Error('Every seed fabric needs a dateAdded')
      await createFabric(db, userId, fabric, fabric.dateAdded)
    }
    return fabrics.length
  })
  console.log(`Seeded ${DEMO_USER.email}: ${SEED_CATEGORIES.length} categories, ${count} fabrics.`)
}

try {
  await main()
} catch (err) {
  console.error(err)
  process.exitCode = 1
} finally {
  await getPool().end()
}
