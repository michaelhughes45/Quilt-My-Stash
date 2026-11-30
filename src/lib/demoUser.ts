/**
 * The demo account `npm run db:seed` fills with the prototype's sample stash. It exists only on
 * the Neon development branch (the seed refuses any other database), so the password isn't a secret.
 */
export const DEMO_USER = {
  email: 'demo@quiltmystash.test',
  name: 'Demo Quilter',
  password: 'demo-stash-2026',
} as const
