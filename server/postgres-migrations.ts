
import type { Pool } from 'pg'

const migrations = [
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
        funding_goal_cents BIGINT NOT NULL DEFAULT 0,
        funded_cents BIGINT NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'USD',
        status TEXT NOT NULL DEFAULT 'draft',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_startups_status_created
        ON startups(status, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_startups_category ON startups(category);
      CREATE INDEX IF NOT EXISTS idx_startups_owner ON startups(owner_id);
      CREATE INDEX IF NOT EXISTS idx_startups_funded
        ON startups(funded_cents DESC);

      CREATE TABLE IF NOT EXISTS funding (
        id TEXT PRIMARY KEY,
        startup_id TEXT NOT NULL REFERENCES startups(id) ON DELETE CASCADE,
        investor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        amount_cents BIGINT NOT NULL,
        message TEXT,
        status TEXT NOT NULL DEFAULT 'committed',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_funding_startup
        ON funding(startup_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_funding_investor
        ON funding(investor_id, created_at DESC);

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
      CREATE INDEX IF NOT EXISTS idx_help_startup
        ON help_requests(startup_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_help_requester
        ON help_requests(requester_id, created_at DESC);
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
      CREATE INDEX IF NOT EXISTS idx_idempotency_created
        ON idempotency_keys(created_at);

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
      CREATE INDEX IF NOT EXISTS idx_audit_created
        ON audit_events(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_audit_actor
        ON audit_events(actor_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_audit_entity
        ON audit_events(entity_type, entity_id);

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
      CREATE INDEX IF NOT EXISTS idx_outbox_status
        ON notification_outbox(status, created_at);

      CREATE INDEX IF NOT EXISTS idx_startups_status_funded
        ON startups(status, funded_cents DESC);
      CREATE INDEX IF NOT EXISTS idx_help_status
        ON help_requests(status, created_at DESC);
    `,
  },
  {
    id: '003_account_email_security',
    sql: `
      ALTER TABLE users ADD COLUMN email_verified_at TEXT;

      UPDATE users SET email_verified_at = created_at;

      CREATE TABLE IF NOT EXISTS auth_tokens (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        purpose TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        consumed_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_auth_tokens_user
        ON auth_tokens(user_id, purpose, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_auth_tokens_expiry
        ON auth_tokens(expires_at);
    `,
  },
  {
    id: '004_payments_and_uploads',
    sql: `
      ALTER TABLE funding
        ADD COLUMN provider TEXT NOT NULL DEFAULT 'manual';
      ALTER TABLE funding ADD COLUMN provider_ref TEXT;

      CREATE UNIQUE INDEX IF NOT EXISTS idx_funding_provider_ref
        ON funding(provider_ref)
        WHERE provider_ref IS NOT NULL;

      CREATE INDEX IF NOT EXISTS idx_funding_status
        ON funding(status, created_at DESC);

      CREATE TABLE IF NOT EXISTS payment_events (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        funding_id TEXT REFERENCES funding(id) ON DELETE SET NULL,
        processed_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS uploads (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        storage_key TEXT NOT NULL,
        storage TEXT NOT NULL DEFAULT 'local',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_uploads_owner
        ON uploads(owner_id, created_at DESC);
    `,
  },
] as const

export async function runPostgresMigrations(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    )
  `)

  for (const migration of migrations) {
    const client = await pool.connect()

    try {
      await client.query('BEGIN')
      await client.query('SELECT pg_advisory_xact_lock(724190261)')

      const result = await client.query<{ id: string }>(
        'SELECT id FROM schema_migrations WHERE id = $1',
        [migration.id],
      )

      if (result.rowCount === 0) {
        await client.query(migration.sql)
        await client.query(
          'INSERT INTO schema_migrations (id, applied_at) VALUES ($1, $2)',
          [migration.id, new Date().toISOString()],
        )
      }

      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  }
}
