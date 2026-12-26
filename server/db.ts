import { accessSync, chmodSync, constants, existsSync, mkdirSync } from 'node:fs'
import { AsyncLocalStorage } from 'node:async_hooks'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { config } from './config.ts'
import { toPostgresSql } from './sql.ts'
import { initPostgresDb, pgAfterCommit, pgGetAll, pgGetOne, pgRun, pgTransaction } from './postgres-db.ts'

/**
 * Opens SQLite with an actionable failure message. A missing writable disk is
 * the most common deployment failure: serverless filesystems are read-only or
 * ephemeral, so the process must point DATABASE_PATH at a persistent volume.
 */
function openDatabase(): DatabaseSync {
  try {
    const databaseDirectory = dirname(config.databasePath)
    mkdirSync(databaseDirectory, { recursive: true, mode: 0o700 })
    accessSync(databaseDirectory, constants.W_OK)

    if (config.isProduction && !config.allowEmptyProductionDatabase) {
      if (!existsSync(config.databasePath)) {
        throw new Error(
          `Production database not found at ${config.databasePath}; refusing to create an empty database. Restore a verified backup before starting.`,
        )
      }

      accessSync(config.databasePath, constants.R_OK | constants.W_OK)
      const probe = new DatabaseSync(config.databasePath, { readOnly: true })
      try {
        const usersTable = probe
          .prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'users'")
          .get()
        if (!usersTable) {
          throw new Error(
            `Production database at ${config.databasePath} has no users table; refusing to initialize an empty database.`,
          )
        }
      } finally {
        probe.close()
      }
    }

    const connection = new DatabaseSync(config.databasePath)

    // Password hashes, session ids, and WAL files must not be world-readable.
    try {
      chmodSync(dirname(config.databasePath), 0o700)
      chmodSync(config.databasePath, 0o600)
    } catch {
      // Windows and some mounted filesystems do not implement POSIX modes.
    }

    connection.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      PRAGMA busy_timeout = 5000;
      PRAGMA synchronous = NORMAL;
      PRAGMA trusted_schema = OFF;
      PRAGMA journal_size_limit = 67108864;
    `)

    return connection
  } catch (error) {
    throw new Error(
      `Cannot open the SQLite database at ${config.databasePath}. ` +
        'Ensure DATABASE_PATH points at a persistent, writable disk. ' +
        'Render/Fly/Railway need an attached volume; serverless filesystems are read-only or wiped between deploys.',
      { cause: error },
    )
  }
}

// The synchronous handle remains available for SQLite backup tooling and the
// existing SQLite tests. Application code uses the async functions below.
export const db = config.databaseDriver === 'sqlite' ? openDatabase() : undefined as unknown as DatabaseSync

/**
 * Migrations are additive and recorded so a database created before the
 * migration runner existed can adopt it without losing data.
 */
const migrations: ReadonlyArray<{ id: string; sql: string }> = [
  {
    id: '001_core_schema',
    sql: `
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        avatar_url TEXT,
        bio TEXT,
        role TEXT NOT NULL DEFAULT 'founder',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);

      CREATE TABLE IF NOT EXISTS startups (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        tagline TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        stage TEXT NOT NULL,
        location TEXT,
        website TEXT,
        logo_url TEXT,
        cover_url TEXT,
        pitch_deck_url TEXT,
        founded_year INTEGER,
        team_size INTEGER,
        problem TEXT,
        solution TEXT,
        market TEXT,
        business_model TEXT,
        traction TEXT,
        funding_goal_cents INTEGER NOT NULL DEFAULT 0,
        funded_cents INTEGER NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'USD',
        status TEXT NOT NULL DEFAULT 'draft',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_startups_status_created ON startups(status, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_startups_category ON startups(category);
      CREATE INDEX IF NOT EXISTS idx_startups_owner ON startups(owner_id);
      CREATE INDEX IF NOT EXISTS idx_startups_funded ON startups(funded_cents DESC);

      CREATE TABLE IF NOT EXISTS funding (
        id TEXT PRIMARY KEY,
        startup_id TEXT NOT NULL REFERENCES startups(id) ON DELETE CASCADE,
        investor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        amount_cents INTEGER NOT NULL,
        message TEXT,
        status TEXT NOT NULL DEFAULT 'committed',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_funding_startup ON funding(startup_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_funding_investor ON funding(investor_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS help_requests (
        id TEXT PRIMARY KEY,
        startup_id TEXT NOT NULL REFERENCES startups(id) ON DELETE CASCADE,
        requester_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        message TEXT NOT NULL,
        contact_email TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_help_startup ON help_requests(startup_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_help_requester ON help_requests(requester_id, created_at DESC);
    `,
  },
  {
    id: '002_operations',
    sql: `
      CREATE TABLE IF NOT EXISTS idempotency_keys (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        scope TEXT NOT NULL,
        key TEXT NOT NULL,
        request_hash TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'processing',
        response_status INTEGER,
        response_body TEXT,
        created_at TEXT NOT NULL,
        completed_at TEXT,
        PRIMARY KEY (user_id, scope, key)
      );
      CREATE INDEX IF NOT EXISTS idx_idempotency_created ON idempotency_keys(created_at);

      CREATE TABLE IF NOT EXISTS audit_events (
        id TEXT PRIMARY KEY,
        actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT,
        metadata TEXT,
        ip TEXT,
        user_agent TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_events(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_events(actor_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_events(entity_type, entity_id);

      CREATE TABLE IF NOT EXISTS notification_outbox (
        id TEXT PRIMARY KEY,
        to_email TEXT NOT NULL,
        subject TEXT NOT NULL,
        html TEXT NOT NULL,
        text_body TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        attempts INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        provider_id TEXT,
        created_at TEXT NOT NULL,
        sent_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_outbox_status ON notification_outbox(status, created_at);

      CREATE INDEX IF NOT EXISTS idx_startups_status_funded ON startups(status, funded_cents DESC);
      CREATE INDEX IF NOT EXISTS idx_help_status ON help_requests(status, created_at DESC);
    `,
  },
  {
    id: '003_account_email_security',
    sql: `
      ALTER TABLE users ADD COLUMN email_verified_at TEXT;

      -- Accounts that existed before verification shipped are trusted. New
      -- registrations start unverified and must confirm their address.
      UPDATE users SET email_verified_at = created_at;

      CREATE TABLE IF NOT EXISTS auth_tokens (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        purpose TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        consumed_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_auth_tokens_user ON auth_tokens(user_id, purpose, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_auth_tokens_expiry ON auth_tokens(expires_at);
    `,
  },
  {
    id: '004_payments_and_uploads',
    sql: `
      -- Manual pledges stay the default; Stripe rows carry their provider
      -- reference so a webhook can settle exactly one funding row once.
      ALTER TABLE funding ADD COLUMN provider TEXT NOT NULL DEFAULT 'manual';
      ALTER TABLE funding ADD COLUMN provider_ref TEXT;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_funding_provider_ref
        ON funding(provider_ref) WHERE provider_ref IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_funding_status ON funding(status, created_at DESC);

      CREATE TABLE IF NOT EXISTS payment_events (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        funding_id TEXT REFERENCES funding(id) ON DELETE SET NULL,
        processed_at TEXT NOT NULL
      );

      -- Upload ownership: the row is written at upload time so deletion can
      -- be authorised against the uploader, not guessed from the URL.
      CREATE TABLE IF NOT EXISTS uploads (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        storage_key TEXT NOT NULL,
        storage TEXT NOT NULL DEFAULT 'local',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_uploads_owner ON uploads(owner_id, created_at DESC);
    `,
  },
]

export function initDb(): void | Promise<void> {
  if (config.databaseDriver === 'postgres') {
    return initPostgresDb()
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `)

  const applied = new Set(
    db.prepare('SELECT id FROM schema_migrations').all().map((row) => (row as { id: string }).id),
  )

  for (const migration of migrations) {
    if (applied.has(migration.id)) continue
    transactionSync(() => {
      db.exec(migration.sql)
      db.prepare('INSERT OR IGNORE INTO schema_migrations (id, applied_at) VALUES (?, ?)').run(
        migration.id,
        nowIso(),
      )
    })
  }
}

export async function getSchemaVersion(): Promise<string> {
  return (await getOne<{ id: string }>('SELECT id FROM schema_migrations ORDER BY id DESC LIMIT 1'))?.id ?? 'none'
}

export type SqlValue = string | number | bigint | null | Uint8Array

type SqliteTransactionContext = {
  savepointCounter: number
  afterCommit: Array<() => void>
}
const sqliteContext = new AsyncLocalStorage<SqliteTransactionContext>()
let sqliteQueue: Promise<void> = Promise.resolve()

async function withSqliteLock<T>(work: () => T | Promise<T>): Promise<T> {
  const previous = sqliteQueue
  let release!: () => void
  sqliteQueue = new Promise<void>((resolve) => { release = resolve })
  await previous
  try { return await work() } finally { release() }
}

export async function getOne<T>(sql: string, params: SqlValue[] = []): Promise<T | undefined> {
  if (config.databaseDriver === 'postgres') return pgGetOne<T & import('pg').QueryResultRow>(toPostgresSql(sql), params as never[]) as Promise<T | undefined>
  const query = () => db.prepare(sql).get(...params) as T | undefined
  return sqliteContext.getStore() ? query() : withSqliteLock(query)
}

export async function getAll<T>(sql: string, params: SqlValue[] = []): Promise<T[]> {
  if (config.databaseDriver === 'postgres') return pgGetAll<T & import('pg').QueryResultRow>(toPostgresSql(sql), params as never[]) as Promise<T[]>
  const query = () => db.prepare(sql).all(...params) as T[]
  return sqliteContext.getStore() ? query() : withSqliteLock(query)
}

export async function run(sql: string, params: SqlValue[] = []): Promise<{ changes: number }> {
  if (config.databaseDriver === 'postgres') return pgRun(toPostgresSql(sql), params as never[])
  const query = () => {
    const result = db.prepare(sql).run(...params)
    return { changes: Number(result.changes) }
  }
  return sqliteContext.getStore() ? query() : withSqliteLock(query)
}

/** Convert positional SQLite placeholders at the boundary, preserving quoted literals. */
/**
 * Runs work atomically. Nested calls use savepoints instead of failing on
 * `BEGIN`, so a service that is already transactional (funding) can be called
 * from a larger transaction (idempotency) without changing its contract.
 */
export async function transaction<T>(fn: () => T | Promise<T>): Promise<T> {
  if (config.databaseDriver === 'postgres') return pgTransaction(async () => await fn())
  const existingContext = sqliteContext.getStore()
  if (existingContext) {
    const savepoint = `ellipse_sqlite_sp_${++existingContext.savepointCounter}`
    const callbackCount = existingContext.afterCommit.length
    db.exec(`SAVEPOINT ${savepoint}`)
    try {
      const result = await fn()
      db.exec(`RELEASE ${savepoint}`)
      return result
    } catch (error) {
      existingContext.afterCommit.length = callbackCount
      db.exec(`ROLLBACK TO ${savepoint}`)
      db.exec(`RELEASE ${savepoint}`)
      throw error
    }
  }

  return withSqliteLock(async () => {
    db.exec('BEGIN IMMEDIATE')
    const context: SqliteTransactionContext = { savepointCounter: 0, afterCommit: [] }
    try {
      const result = await sqliteContext.run(context, fn)
      db.exec('COMMIT')
      for (const callback of context.afterCommit) setImmediate(callback)
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  })
}

export function afterCommit(callback: () => void): void {
  if (config.databaseDriver === 'postgres') {
    pgAfterCommit(callback)
    return
  }
  const context = sqliteContext.getStore()
  if (context) context.afterCommit.push(callback)
  else setImmediate(callback)
}

function transactionSync<T>(fn: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export interface UserRow {
  id: string
  name: string
  email: string
  password_hash: string
  avatar_url: string | null
  bio: string | null
  role: string
  created_at: string
  email_verified_at: string | null
}

export interface StartupRow {
  id: string
  owner_id: string
  name: string
  slug: string
  tagline: string
  description: string
  category: string
  stage: string
  location: string | null
  website: string | null
  logo_url: string | null
  cover_url: string | null
  pitch_deck_url: string | null
  founded_year: number | null
  team_size: number | null
  problem: string | null
  solution: string | null
  market: string | null
  business_model: string | null
  traction: string | null
  funding_goal_cents: number
  funded_cents: number
  currency: string
  status: string
  created_at: string
  updated_at: string
}

export interface FundingRow {
  id: string
  startup_id: string
  investor_id: string
  amount_cents: number
  message: string | null
  status: string
  created_at: string
}

export interface HelpRow {
  id: string
  startup_id: string
  requester_id: string
  kind: string
  message: string
  contact_email: string
  status: string
  created_at: string
}

export function nowIso(): string {
  return new Date().toISOString()
}
