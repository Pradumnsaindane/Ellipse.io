/**
 * CLI wrapper for `npm run db:seed` / `npm run db:seed:force`.
 *
 * The production destructive-operation guard runs here, before
 * `server/seed.ts` (and therefore the database layer) is imported, so a
 * refused `seed --force` in production never opens or modifies the database.
 * See `server/destructive-guard.ts` for the override contract.
 */
import { exitIfDestructiveRefused } from '../server/destructive-guard.ts'

const args = process.argv.slice(2)
if (args.includes('--force')) {
  exitIfDestructiveRefused('seed-force')
  if (process.env.NODE_ENV === 'production') {
    process.env.ALLOW_EMPTY_PRODUCTION_DATABASE = 'true'
  }
}

const { runSeedCli } = await import('../server/seed.ts')
await runSeedCli(args)
