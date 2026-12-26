import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { Pool } from 'pg'
import { runPostgresMigrations } from '../server/postgres-migrations.ts'

if (existsSync('.env.postgres.local')) process.loadEnvFile('.env.postgres.local')

const sourcePath = resolve(
  process.env.SQLITE_SOURCE_PATH ?? 'server/data/ellipse.db',
)

const tables = [
  'users',
  'startups',
  'sessions',
  'funding',
  'help_requests',
  'idempotency_keys',
  'audit_events',
  'notification_outbox',
  'auth_tokens',
  'payment_events',
  'uploads',
]

let connectionString = process.env.DATABASE_URL
if (!connectionString) {
  const url = new URL('postgresql://127.0.0.1:5435')
  url.username = process.env.POSTGRES_USER
  url.password = process.env.POSTGRES_PASSWORD
  url.pathname = '/' + process.env.POSTGRES_DB
  connectionString = url.toString()
}

const pool = new Pool({
  connectionString,
  // Hosted Render Postgres requires TLS; verify the server certificate.
  ssl: { rejectUnauthorized: true },
  max: 1,
})

const source = new DatabaseSync(sourcePath, { readOnly: true })

let client

try {
  console.log('Starting SQLite → PostgreSQL migration')
  console.log('Source:', sourcePath)

  // Apply the additive schema before checking the empty destination. This
  // supports a newly provisioned PostgreSQL database and is safe to repeat.
  await runPostgresMigrations(pool)

  client = await pool.connect()

  await client.query('BEGIN')

  // Confirm every destination table is empty before importing.
  for (const table of tables) {
    const result = await client.query(
      `SELECT COUNT(*)::int AS count FROM "${table}"`,
    )

    if (result.rows[0].count !== 0) {
      throw new Error(
        `Destination table "${table}" is not empty. Import aborted.`,
      )
    }
  }

  let totalImported = 0

  for (const table of tables) {
    const columns = source
      .prepare(`PRAGMA table_info("${table}")`)
      .all()
      .map(column => column.name)

    const rows = source
      .prepare(`SELECT * FROM "${table}"`)
      .all()

    if (rows.length === 0) {
      console.log(`${table}: 0 records (skipped)`)
      continue
    }

    const columnList = columns
      .map(column => `"${column}"`)
      .join(', ')

    const placeholders = columns
      .map((_, index) => `$${index + 1}`)
      .join(', ')

    const insertSql =
      `INSERT INTO "${table}" (${columnList}) VALUES (${placeholders})`

    for (const row of rows) {
      const values = columns.map(column => row[column])

      await client.query(insertSql, values)
    }

    totalImported += rows.length

    console.log(`${table}: imported ${rows.length} records`)
  }

  // Verify all row counts before committing.
  console.log('\nVerifying imported records:')

  for (const table of tables) {
    const sourceCount = source
      .prepare(`SELECT COUNT(*) AS count FROM "${table}"`)
      .get().count

    const destinationResult = await client.query(
      `SELECT COUNT(*)::int AS count FROM "${table}"`,
    )

    const destinationCount = destinationResult.rows[0].count

    if (Number(sourceCount) !== destinationCount) {
      throw new Error(
        `Count mismatch in ${table}: source=${sourceCount}, destination=${destinationCount}`,
      )
    }

    console.log(`${table}: PASS (${destinationCount})`)
  }

  const sourceFundingTotal = Number(
    source.prepare('SELECT COALESCE(SUM(amount_cents), 0) AS total FROM funding').get().total,
  )
  const destinationFundingTotal = Number(
    (await client.query('SELECT COALESCE(SUM(amount_cents), 0) AS total FROM funding')).rows[0].total,
  )
  const sourceStartupTotal = Number(
    source.prepare('SELECT COALESCE(SUM(funded_cents), 0) AS total FROM startups').get().total,
  )
  const destinationStartupTotal = Number(
    (await client.query('SELECT COALESCE(SUM(funded_cents), 0) AS total FROM startups')).rows[0].total,
  )
  if (sourceFundingTotal !== destinationFundingTotal) {
    throw new Error(
      `Funding total mismatch: source=${sourceFundingTotal}, destination=${destinationFundingTotal}`,
    )
  }
  if (sourceStartupTotal !== destinationStartupTotal) {
    throw new Error(
      `Startup funded total mismatch: source=${sourceStartupTotal}, destination=${destinationStartupTotal}`,
    )
  }
  console.log(`Funding cents: PASS (${destinationFundingTotal})`)
  console.log(`Startup funded cents: PASS (${destinationStartupTotal})`)

  await client.query('COMMIT')

  console.log('\nMigration completed successfully.')
  console.log('Total records imported:', totalImported)
  console.log('PostgreSQL transaction committed.')
} catch (error) {
  if (client) {
    await client.query('ROLLBACK')
  }

  console.error('\nMigration failed. Transaction rolled back.')
  console.error(error)

  process.exitCode = 1
} finally {
  source.close()

  if (client) client.release()

  await pool.end()
}
