import { existsSync } from 'node:fs'

/**
 * Loads `.env` for local runs. Variables already set (Vercel's, or the shell's) win.
 * There's no `.env` on Vercel, so this does nothing there.
 */
export function loadLocalEnv(): void {
  if (existsSync('.env')) process.loadEnvFile('.env')
}
