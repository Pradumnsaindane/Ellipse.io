import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { chmodSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))

const VALID_EMAIL = {
  RESEND_API_KEY: 're_test_fake',
  EMAIL_FROM: 'Ellipse <hello@ellipse.example>',
}

/**
 * Controlled production environment. Every integration variable starts as an
 * explicit empty string, which blocks the developer's `.env` from filling it
 * (Node's env loader never overrides variables that are already set), so
 * "missing" cases are genuinely missing. Refusal cases must fail inside
 * `server/config.ts` before the database is opened — asserted via the temp
 * database never being created.
 */
function prodEnv(overrides: Record<string, string>, databasePath: string) {
  return {
    NODE_ENV: 'production',
    APP_ORIGIN: 'https://ellipse.example',
    HOST: '127.0.0.1',
    PORT: '8799',
    DATABASE_PATH: databasePath,
    DATABASE_URL: 'postgresql://test.invalid/ellipse-test',
    ALLOW_EMPTY_PRODUCTION_DATABASE: 'false',
    LOG_LEVEL: 'error',
    DEMO_MODE: 'false',
    SEED_DEMO_DATA: 'false',
    ...VALID_EMAIL,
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
    ...overrides,
  }
}

function refuseCase(name: string, overrides: Record<string, string>, pattern: RegExp) {
  test(`production refuses: ${name}`, () => {
    const databasePath = join(tmpdir(), `ellipse-prodconfig-${randomUUID()}.db`)
    const result = spawnSync(process.execPath, ['server/index.ts'], {
      cwd: root,
      env: prodEnv(overrides, databasePath),
      encoding: 'utf8',
      timeout: 20_000,
    })
    assert.ifError(result.error)
    assert.notEqual(result.status, 0, String(result.stderr).slice(0, 400))
    assert.match(String(result.stderr), pattern)
    assert.equal(existsSync(databasePath), false, 'database must not be created')
    rmSync(databasePath, { force: true })
  })
}

refuseCase('missing RESEND_API_KEY', {}, /RESEND_API_KEY is required in production/)
refuseCase(
  'missing production database',
  { ...VALID_EMAIL, DATABASE_URL: '' },
  /DATABASE_URL is required in production/,
)
test('production refuses an existing empty database without initializing it', () => {
  const databasePath = join(root, `.ellipse-prodconfig-empty-${randomUUID()}.db`)
  const emptyDatabase = new DatabaseSync(databasePath)
  emptyDatabase.exec('CREATE TABLE fixture_marker (id INTEGER PRIMARY KEY)')
  emptyDatabase.close()
  assert.equal(existsSync(databasePath), true, 'fixture must create a real SQLite database file')

  const result = spawnSync(process.execPath, ['server/index.ts'], {
    cwd: root,
    env: prodEnv({ ...VALID_EMAIL, DATABASE_URL: '' }, databasePath),
    encoding: 'utf8',
    timeout: 20_000,
  })
  assert.ifError(result.error)
  assert.notEqual(result.status, 0)
  assert.match(String(result.stderr), /DATABASE_URL is required in production/)
  assert.equal(existsSync(databasePath), true, 'existing database must not be deleted')
  rmSync(databasePath, { force: true })
})
test(
  'production refuses an existing database file that is not writable',
  { skip: process.platform === 'win32' || process.getuid?.() === 0 },
  () => {
    const directory = mkdtempSync(join(tmpdir(), 'ellipse-prodconfig-readonly-'))
    const databasePath = join(directory, 'ellipse.db')
    const database = new DatabaseSync(databasePath)
    database.exec('CREATE TABLE users (id TEXT PRIMARY KEY)')
    database.close()
    chmodSync(databasePath, 0o400)

    try {
      const result = spawnSync(process.execPath, ['server/index.ts'], {
        cwd: root,
        env: prodEnv({ ...VALID_EMAIL, DATABASE_URL: '' }, databasePath),
        encoding: 'utf8',
        timeout: 20_000,
      })
      assert.ifError(result.error)
      assert.notEqual(result.status, 0)
      assert.match(String(result.stderr), /DATABASE_URL is required in production/)
      assert.equal(existsSync(databasePath), true, 'existing database must not be deleted')
    } finally {
      chmodSync(databasePath, 0o600)
      rmSync(directory, { recursive: true, force: true })
    }
  },
)
refuseCase(
  'localhost APP_ORIGIN',
  { ...VALID_EMAIL, APP_ORIGIN: 'http://localhost:5173' },
  /public HTTPS origins in production/,
)
refuseCase(
  'HTTP production APP_ORIGIN',
  { ...VALID_EMAIL, APP_ORIGIN: 'http://ellipse.example' },
  /public HTTPS origins in production/,
)
refuseCase(
  'localhost in APP_ORIGINS',
  { ...VALID_EMAIL, APP_ORIGINS: 'https://www.ellipse.example,http://localhost:5173' },
  /public HTTPS origins in production/,
)
refuseCase(
  'empty EMAIL_FROM',
  { RESEND_API_KEY: 're_test_fake' },
  /EMAIL_FROM is required in production/,
)
refuseCase(
  'Turnstile secret without site key',
  { ...VALID_EMAIL, TURNSTILE_SECRET_KEY: 'secret-x' },
  /TURNSTILE_SECRET_KEY and VITE_TURNSTILE_SITE_KEY must be set together in production/,
)
refuseCase(
  'Turnstile site key without secret',
  { ...VALID_EMAIL, VITE_TURNSTILE_SITE_KEY: 'site-x' },
  /TURNSTILE_SECRET_KEY and VITE_TURNSTILE_SITE_KEY must be set together in production/,
)
refuseCase(
  'Turnstile enabled without allowed hostnames',
  { ...VALID_EMAIL, TURNSTILE_SECRET_KEY: 'secret-x', VITE_TURNSTILE_SITE_KEY: 'site-x' },
  /TURNSTILE_ALLOWED_HOSTNAMES is required in production/,
)
refuseCase(
  'Turnstile allowlist entry that is not a bare hostname',
  {
    ...VALID_EMAIL,
    TURNSTILE_SECRET_KEY: 'secret-x',
    VITE_TURNSTILE_SITE_KEY: 'site-x',
    TURNSTILE_ALLOWED_HOSTNAMES: 'https://evil.example',
  },
  /not a bare hostname/,
)
refuseCase(
  'Turnstile allowlist includes localhost',
  {
    ...VALID_EMAIL,
    TURNSTILE_SECRET_KEY: 'secret-x',
    VITE_TURNSTILE_SITE_KEY: 'site-x',
    TURNSTILE_ALLOWED_HOSTNAMES: 'ellipse.example,localhost',
  },
  /cannot contain localhost or loopback hostnames in production/,
)
refuseCase(
  'partial Supabase configuration (URL only)',
  { ...VALID_EMAIL, SUPABASE_URL: 'https://example.supabase.co' },
  /SUPABASE_URL, SUPABASE_SECRET_KEY and SUPABASE_STORAGE_BUCKET must be set together in production/,
)
refuseCase(
  'Supabase configured with an empty bucket',
  {
    ...VALID_EMAIL,
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SECRET_KEY: 'secret-x',
  },
  /SUPABASE_URL, SUPABASE_SECRET_KEY and SUPABASE_STORAGE_BUCKET must be set together in production/,
)
refuseCase(
  'Supabase URL that is not a URL',
  {
    ...VALID_EMAIL,
    SUPABASE_URL: 'not-a-url',
    SUPABASE_SECRET_KEY: 'secret-x',
    SUPABASE_STORAGE_BUCKET: 'ellipse-test',
  },
  /SUPABASE_URL is not a valid URL/,
)
refuseCase(
  'Stripe selected without its secrets',
  { PAYMENTS_PROVIDER: 'stripe' },
  /PAYMENTS_PROVIDER=stripe requires STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in production/,
)

test('production without DATABASE_URL leaves an existing SQLite file untouched', () => {
  const databasePath = join(tmpdir(), `ellipse-prodconfig-existing-${randomUUID()}.db`)
  const initialDatabase = new DatabaseSync(databasePath)
  initialDatabase.exec(`
    CREATE TABLE users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      avatar_url TEXT,
      bio TEXT,
      role TEXT NOT NULL DEFAULT 'founder',
      created_at TEXT NOT NULL
    );
    INSERT INTO users (id, name, email, password_hash, created_at)
    VALUES (
      'preserved-user',
      'Existing User',
      'preserved@example.test',
      'test-hash',
      '2026-01-01T00:00:00.000Z'
    );
  `)
  initialDatabase.close()

  try {
    const result = spawnSync(process.execPath, ['server/index.ts'], {
      cwd: root,
      env: prodEnv({ ...VALID_EMAIL, DATABASE_URL: '' }, databasePath),
      encoding: 'utf8',
      timeout: 20_000,
    })
    assert.notEqual(result.status, 0)
    assert.match(String(result.stderr), /DATABASE_URL is required in production/)
    const persistedDatabase = new DatabaseSync(databasePath, { readOnly: true })
    assert.equal(persistedDatabase.prepare('SELECT count(*) AS count FROM users').get()?.count, 1)
    persistedDatabase.close()
  } finally {
    for (const suffix of ['', '-wal', '-shm']) {
      rmSync(`${databasePath}${suffix}`, { force: true })
    }
  }
})

test('production configuration uses PostgreSQL and requires a URL before startup', () => {
  const result = spawnSync(process.execPath, ['server/index.ts'], {
    cwd: root,
    env: prodEnv({ ...VALID_EMAIL, DATABASE_URL: '' }, join(tmpdir(), `ellipse-prodconfig-${randomUUID()}.db`)),
    encoding: 'utf8',
    timeout: 20_000,
  })
  assert.notEqual(result.status, 0)
  assert.match(String(result.stderr), /DATABASE_URL is required in production/)
})
