import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const defaultDatabasePath = join(root, 'server/data/ellipse.db')

const PROD_VALID = {
  NODE_ENV: 'production',
  RESEND_API_KEY: 're_test_fake',
  EMAIL_FROM: 'Ellipse <hello@ellipse.example>',
}

/**
 * Controlled environment for script spawns. Integration variables start as
 * explicit empty strings so the developer's `.env` cannot fill them, and the
 * database always points at an isolated temp file.
 */
function scriptEnv(databasePath: string, overrides: Record<string, string> = {}) {
  return {
    DATABASE_PATH: databasePath,
    ALLOW_EMPTY_PRODUCTION_DATABASE: 'false',
    LOG_LEVEL: 'error',
    APP_ORIGIN: 'https://ellipse.example',
    HOST: '127.0.0.1',
    PORT: '8799',
    RESEND_API_KEY: '',
    EMAIL_FROM: '',
    SUPABASE_URL: '',
    SUPABASE_SECRET_KEY: '',
    SUPABASE_STORAGE_BUCKET: '',
    TURNSTILE_SECRET_KEY: '',
    VITE_TURNSTILE_SITE_KEY: '',
    TURNSTILE_ALLOWED_HOSTNAMES: '',
    PAYMENTS_PROVIDER: 'manual',
    STRIPE_SECRET_KEY: '',
    STRIPE_WEBHOOK_SECRET: '',
    SENTRY_DSN: '',
    // DEMO_MODE / SEED_DEMO_DATA deliberately absent: explicit 'false' would
    // (correctly) suppress development seeding, and neither is set in `.env`.
    ...overrides,
  }
}

function runScript(script: string, args: string[], env: Record<string, string>) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    env,
    encoding: 'utf8',
    timeout: 30_000,
  })
}

function tmpDbPath(name: string): string {
  return join(tmpdir(), `ellipse-destructive-${name}-${process.pid}.db`)
}

function cleanup(path: string): void {
  for (const suffix of ['', '-wal', '-shm']) rmSync(`${path}${suffix}`, { force: true })
}

function fileHash(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

/** A minimal pre-existing database the scripts must never silently alter. */
function createSentinelDb(path: string): void {
  mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec('CREATE TABLE sentinel (id INTEGER PRIMARY KEY, note TEXT)')
  db.prepare('INSERT INTO sentinel (note) VALUES (?)').run('do-not-touch')
  db.close()
}

function queryCount(path: string, sql: string): number {
  const db = new DatabaseSync(path)
  try {
    const row = db.prepare(sql).get() as Record<string, unknown> | undefined
    const value = row ? Object.values(row)[0] : undefined
    return typeof value === 'number' ? value : Number(value ?? -1)
  } finally {
    db.close()
  }
}

function defaultDbHash(): string | null {
  return existsSync(defaultDatabasePath) ? fileHash(defaultDatabasePath) : null
}

function assertDefaultDbUntouched(before: string | null): void {
  assert.equal(defaultDbHash(), before, 'default DATABASE_PATH file must not be modified')
}

test('production refuses seed --force without the override and leaves the database untouched', () => {
  const dbPath = tmpDbPath('seed-refused')
  createSentinelDb(dbPath)
  const before = fileHash(dbPath)
  const result = runScript('scripts/seed.mjs', ['--force'], scriptEnv(dbPath, { NODE_ENV: 'production' }))
  assert.ifError(result.error)
  assert.notEqual(result.status, 0)
  assert.match(String(result.stderr), /ELLIPSE_DESTRUCTIVE_OVERRIDE=seed-force/)
  assert.equal(fileHash(dbPath), before)
  cleanup(dbPath)
})

test('production refuses seed --force with the wrong operation token', () => {
  const dbPath = tmpDbPath('seed-wrong-token')
  createSentinelDb(dbPath)
  const before = fileHash(dbPath)
  const result = runScript(
    'scripts/seed.mjs',
    ['--force'],
    scriptEnv(dbPath, { NODE_ENV: 'production', ELLIPSE_DESTRUCTIVE_OVERRIDE: 'db-reset' }),
  )
  assert.ifError(result.error)
  assert.notEqual(result.status, 0)
  assert.match(String(result.stderr), /ELLIPSE_DESTRUCTIVE_OVERRIDE=seed-force/)
  assert.equal(fileHash(dbPath), before)
  cleanup(dbPath)
})

test('production refuses db:reset without the override and leaves the database untouched', () => {
  const dbPath = tmpDbPath('reset-refused')
  createSentinelDb(dbPath)
  const before = fileHash(dbPath)
  const defaultBefore = defaultDbHash()
  const result = runScript('scripts/reset-db.mjs', [], scriptEnv(dbPath, { NODE_ENV: 'production' }))
  assert.ifError(result.error)
  assert.notEqual(result.status, 0)
  assert.match(String(result.stderr), /ELLIPSE_DESTRUCTIVE_OVERRIDE=db-reset/)
  assert.equal(fileHash(dbPath), before)
  assertDefaultDbUntouched(defaultBefore)
  cleanup(dbPath)
})

test('production seed --force runs only with the exact seed-force override', () => {
  const dbPath = tmpDbPath('seed-override')
  createSentinelDb(dbPath)
  const result = runScript(
    'scripts/seed.mjs',
    ['--force'],
    scriptEnv(dbPath, { ...PROD_VALID, ELLIPSE_DESTRUCTIVE_OVERRIDE: 'seed-force' }),
  )
  assert.ifError(result.error)
  assert.equal(result.status, 0, String(result.stderr).slice(0, 400))
  assert.equal(queryCount(dbPath, "SELECT COUNT(*) AS n FROM users WHERE email = 'maya@ellipse.dev'"), 1)
  cleanup(dbPath)
})

test('production db:reset with override recreates schema at DATABASE_PATH only, seeding nothing', () => {
  const dbPath = join(tmpdir(), `ellipse-destructive-nested-${process.pid}`, 'a', 'b', 'custom.db')
  createSentinelDb(dbPath)
  const defaultBefore = defaultDbHash()
  const result = runScript(
    'scripts/reset-db.mjs',
    [],
    scriptEnv(dbPath, { ...PROD_VALID, ELLIPSE_DESTRUCTIVE_OVERRIDE: 'db-reset' }),
  )
  assert.ifError(result.error)
  assert.equal(result.status, 0, String(result.stderr).slice(0, 400))
  assert.equal(queryCount(dbPath, 'SELECT COUNT(*) AS n FROM users'), 0)
  assert.equal(
    queryCount(dbPath, "SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'sentinel'"),
    0,
  )
  assertDefaultDbUntouched(defaultBefore)
  cleanup(dbPath)
})

test('production db:seed without --force initializes the schema but seeds no demo accounts', () => {
  const dbPath = tmpDbPath('seed-prod-noforce')
  const result = runScript(
    'scripts/seed.mjs',
    [],
    scriptEnv(dbPath, { ...PROD_VALID, ALLOW_EMPTY_PRODUCTION_DATABASE: 'true' }),
  )
  assert.ifError(result.error)
  assert.equal(result.status, 0, String(result.stderr).slice(0, 400))
  assert.equal(queryCount(dbPath, 'SELECT COUNT(*) AS n FROM users'), 0)
  cleanup(dbPath)
})

test('development db:seed and db:seed:force workflows are preserved', () => {
  const dbPath = tmpDbPath('seed-dev')
  const dev = { NODE_ENV: 'development' }

  const seeded = runScript('scripts/seed.mjs', [], scriptEnv(dbPath, dev))
  assert.ifError(seeded.error)
  assert.equal(seeded.status, 0, String(seeded.stderr).slice(0, 400))
  assert.equal(queryCount(dbPath, "SELECT COUNT(*) AS n FROM users WHERE email = 'maya@ellipse.dev'"), 1)

  const db = new DatabaseSync(dbPath)
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, created_at, email_verified_at)
     VALUES ('usr_extra', 'Extra', 'extra@test.dev', 'x', 'founder', '2026-01-01T00:00:00.000Z', NULL)`,
  ).run()
  db.close()

  const forced = runScript('scripts/seed.mjs', ['--force'], scriptEnv(dbPath, dev))
  assert.ifError(forced.error)
  assert.equal(forced.status, 0, String(forced.stderr).slice(0, 400))
  assert.equal(queryCount(dbPath, "SELECT COUNT(*) AS n FROM users WHERE email = 'extra@test.dev'"), 0)
  assert.equal(queryCount(dbPath, "SELECT COUNT(*) AS n FROM users WHERE email = 'maya@ellipse.dev'"), 1)
  cleanup(dbPath)
})

test('development db:reset removes the configured DATABASE_PATH file and reseeds, nothing else', () => {
  const dbPath = tmpDbPath('reset-dev')
  const dev = { NODE_ENV: 'development' }

  const seeded = runScript('scripts/seed.mjs', [], scriptEnv(dbPath, dev))
  assert.equal(seeded.status, 0, String(seeded.stderr).slice(0, 400))

  const db = new DatabaseSync(dbPath)
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, created_at, email_verified_at)
     VALUES ('usr_extra', 'Extra', 'extra@test.dev', 'x', 'founder', '2026-01-01T00:00:00.000Z', NULL)`,
  ).run()
  db.close()

  const defaultBefore = defaultDbHash()
  const reset = runScript('scripts/reset-db.mjs', [], scriptEnv(dbPath, dev))
  assert.ifError(reset.error)
  assert.equal(reset.status, 0, String(reset.stderr).slice(0, 400))
  assert.equal(queryCount(dbPath, "SELECT COUNT(*) AS n FROM users WHERE email = 'extra@test.dev'"), 0)
  assert.equal(queryCount(dbPath, "SELECT COUNT(*) AS n FROM users WHERE email = 'maya@ellipse.dev'"), 1)
  assertDefaultDbUntouched(defaultBefore)
  cleanup(dbPath)
})
