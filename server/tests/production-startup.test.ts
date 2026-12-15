import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))

/**
 * Runs the `start:prod` launcher in a child process with a controlled,
 * minimal environment. Every case points the database at a fresh temp path
 * and asserts that file is never created: a correct run fails inside
 * `server/config.ts` (production guards) before the database is opened, so
 * these tests can never boot the server, seed, or migrate anything. Empty
 * strings in `env` deliberately block values from the developer's `.env`
 * (Node's env loader never overrides variables that are already set).
 */
function runLauncher(extraEnv: Record<string, string>) {
  const databasePath = join(tmpdir(), `ellipse-startprod-${randomUUID()}.db`)
  const result = spawnSync(process.execPath, ['scripts/start-prod.mjs'], {
    cwd: root,
    env: {
      DATABASE_PATH: databasePath,
      LOG_LEVEL: 'error',
      APP_ORIGIN: '',
      ...extraEnv,
    },
    encoding: 'utf8',
    timeout: 20_000,
  })
  return { result, databasePath }
}

function assertRefusedBeforeBoot(
  extraEnv: Record<string, string>,
  pattern: RegExp,
): void {
  const { result, databasePath } = runLauncher(extraEnv)
  assert.ifError(result.error)
  assert.notEqual(result.status, 0)
  assert.match(String(result.stderr), pattern)
  assert.equal(existsSync(databasePath), false, 'database must not be created')
  rmSync(databasePath, { force: true })
}

test('start:prod refuses an explicitly conflicting NODE_ENV', () => {
  assertRefusedBeforeBoot(
    { NODE_ENV: 'development' },
    /Refusing to start: NODE_ENV is set to "development"/,
  )
  assertRefusedBeforeBoot(
    { NODE_ENV: 'test' },
    /Refusing to start: NODE_ENV is set to "test"/,
  )
})

test('start:prod applies production posture when NODE_ENV is unset', () => {
  // APP_ORIGIN is blocked to '', so reaching config's production-only
  // APP_ORIGIN error proves the launcher set NODE_ENV=production itself.
  assertRefusedBeforeBoot({}, /Set APP_ORIGIN .* when NODE_ENV=production/)
})

test('start:prod accepts an explicit NODE_ENV=production', () => {
  assertRefusedBeforeBoot(
    { NODE_ENV: 'production' },
    /Set APP_ORIGIN .* when NODE_ENV=production/,
  )
})

test('production startup refuses demo seeding and shared-account demo mode', () => {
  assertRefusedBeforeBoot(
    { APP_ORIGIN: 'https://ellipse.example', SEED_DEMO_DATA: 'true' },
    /SEED_DEMO_DATA=true is not allowed in production/,
  )
  assertRefusedBeforeBoot(
    { APP_ORIGIN: 'https://ellipse.example', DEMO_MODE: 'true' },
    /DEMO_MODE=true is not allowed in production/,
  )
})
