/**
 * npm run db:seed (development only): creates or reuses the demo user (src/lib/demoUser.ts) with
 * a confirmed email, then replaces their categories, fabrics and projects with the prototype's
 * sample stash and projects. Safe to re-run. Refuses unless DATABASE_URL's host is DEMO_SEED_HOST.
 */
import { loadLocalEnv } from '../scripts/loadEnv.js'
import { seedRefusal } from '../scripts/seedLib.js'
import { DEMO_USER } from '../src/lib/demoUser.js'
import { COMPONENTS, type ComponentKey } from '../src/lib/projectTypes.js'
import { fabricSchema } from '../src/lib/validations/fabrics.js'
import { projectCreateSchema } from '../src/lib/validations/projects.js'
import type { Db } from '../api/_lib/db.js'
import { SEED_CATEGORIES, SEED_FABRICS, SEED_PROJECTS, type SeedProject } from './seedData.js'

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
const { addAllocation, createProject } = await import('../api/_lib/projectQueries.js')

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

/**
 * One sample project through the same code the API uses, then its status, dates and "last
 * updated" set directly (Finish isn't built yet; the finished ones' fabric is already gone, so
 * their rows keep only a snapshot of what was used).
 */
async function seedProject(db: Db, userId: string, sample: SeedProject, fabricIds: Map<string, string>): Promise<void> {
  const input = projectCreateSchema.parse({
    ...sample,
    components: sample.components.map((c) => ({ component: c.component, unit: COMPONENTS[c.component as ComponentKey].unit, qtyNeeded: c.qtyNeeded })),
  })
  const project = await createProject(db, userId, input)
  for (const [i, sampleItem] of sample.components.entries()) {
    const componentId = project.components[i].id
    for (const a of sampleItem.allocations) {
      if ('fabric' in a) {
        const fabricId = fabricIds.get(a.fabric)
        if (!fabricId) throw new Error(`No seed fabric ${a.fabric}`)
        await addAllocation(db, userId, componentId, fabricId, a.qty)
      } else {
        await db('insert into allocations (component_id, qty, qty_deducted, fabric_snapshot) values ($1, $2, $2, $3)', [componentId, a.qty, a.snapshot])
      }
    }
  }
  await db(
    `update projects set status = $2, date_started = $3, date_finished = $4, updated_at = $5::date + time '12:00'
      where id = $1`,
    [project.id, sample.status, sample.dateStarted, sample.dateFinished, sample.updated],
  )
  for (const note of sample.notes) {
    await db(
      `insert into project_notes (project_id, body, created_at, updated_at)
       values ($1, $2, $3::date + time '12:00', $3::date + time '12:00')`,
      [project.id, note.body, note.created],
    )
  }
}

async function main(): Promise<void> {
  const userId = await demoUserId()
  const fabrics = SEED_FABRICS.map((f) => ({ key: f.key, input: fabricSchema.parse(f) }))
  await transaction(async (db) => {
    await db('delete from projects where user_id = $1', [userId])
    await db('delete from fabrics where user_id = $1', [userId])
    await db('delete from categories where user_id = $1', [userId])
    await resolveCategories(db, userId, SEED_CATEGORIES)
    const fabricIds = new Map<string, string>()
    for (const { key, input } of fabrics) {
      if (!input.dateAdded) throw new Error('Every seed fabric needs a dateAdded')
      fabricIds.set(key, (await createFabric(db, userId, input, input.dateAdded)).id)
    }
    for (const sample of SEED_PROJECTS) await seedProject(db, userId, sample, fabricIds)
  })
  console.log(
    `Seeded ${DEMO_USER.email}: ${SEED_CATEGORIES.length} categories, ${fabrics.length} fabrics, ${SEED_PROJECTS.length} projects.`,
  )
}

try {
  await main()
} catch (err) {
  console.error(err)
  process.exitCode = 1
} finally {
  await getPool().end()
}
