/**
 * CLI entry for `npm run db:reset`: deletes the database file at the
 * *configured* `DATABASE_PATH` (never a hardcoded relative path), recreates
 * the schema, and — in development only — reseeds demo data.
 *
 * The production destructive-operation guard runs before `server/config.ts`
 * or the database layer are imported, so a refused reset in production
 * leaves the database file untouched. See `server/destructive-guard.ts`.
 */
import { rmSync } from 'node:fs'
import { exitIfDestructiveRefused } from '../server/destructive-guard.ts'

exitIfDestructiveRefused('db-reset')

if (process.env.NODE_ENV === 'production') {
  process.env.ALLOW_EMPTY_PRODUCTION_DATABASE = 'true'
}
// This explicit maintenance CLI remains SQLite based for backup/recovery.
// The HTTP service still requires DATABASE_URL and never falls back.
process.env.ELLIPSE_SQLITE_ADMIN_MODE = 'true'

const { config } = await import('../server/config.ts')

for (const suffix of ['', '-wal', '-shm']) {
  rmSync(`${config.databasePath}${suffix}`, { force: true })
}

const { initDb } = await import('../server/db.ts')
initDb()

if (config.isProduction) {
  console.log(
    'Database reset complete: schema recreated, no demo data seeded. ' +
      'Create the first account via /signup.',
  )
} else {
  const { seedIfEmpty } = await import('../server/seed.ts')
  await seedIfEmpty()
  console.log('Database reset complete: demo data seeded (development).')
}
