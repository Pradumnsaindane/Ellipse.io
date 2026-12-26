import { AsyncLocalStorage } from 'node:async_hooks'
import { Pool, type PoolClient, type QueryResultRow } from 'pg'
import { config } from './config.ts'
import { runPostgresMigrations } from './postgres-migrations.ts'

type PostgresTransactionContext = {
  client: PoolClient
  savepointCounter: number
  afterCommit: Array<() => void>
}

type PostgresValue =
  | string
  | number
  | bigint
  | boolean
  | null
  | Date
  | Buffer
  | Uint8Array

const transactionContext =
  new AsyncLocalStorage<PostgresTransactionContext>()

let pool: Pool | undefined
let initializationPromise: Promise<void> | undefined

function getPool(): Pool {
  if (!pool) {
    throw new Error(
      'PostgreSQL is not initialized. Call initPostgresDb() first.',
    )
  }

  return pool
}

export async function initPostgresDb(): Promise<void> {
  if (initializationPromise) {
    return initializationPromise
  }

  if (pool) return

  if (!config.databaseUrl) {
    throw new Error(
      'DATABASE_URL is required when PostgreSQL is selected.',
    )
  }

  const connectionPool = new Pool({
    connectionString: config.databaseUrl,
    // Render's internal Postgres endpoint uses self-signed certificates.
    // Require TLS while allowing that certificate, as Render's internal
    // connection guidance requires. Authentication and DB permissions still
    // apply; the connection never falls back to plaintext.
    ssl: config.isProduction ? { rejectUnauthorized: false } : undefined,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    application_name: 'ellipse-api',
  })

  pool = connectionPool

  initializationPromise = (async () => {
    try {
      await connectionPool.query('SELECT 1')
      await runPostgresMigrations(connectionPool)
    } catch (error) {
      pool = undefined
      await connectionPool.end()
      throw error
    }
  })()

  try {
    await initializationPromise
  } catch (error) {
    initializationPromise = undefined
    throw error
  }
}

export async function closePostgresDb(): Promise<void> {
  if (!pool) return

  const currentPool = pool
  pool = undefined
  initializationPromise = undefined

  await currentPool.end()
}

export async function pgGetOne<T extends QueryResultRow>(
  sql: string,
  params: PostgresValue[] = [],
): Promise<T | undefined> {
  const client = transactionContext.getStore()?.client ?? getPool()
  const result = await client.query<T>(sql, params)

  return result.rows[0]
}

export async function pgGetAll<T extends QueryResultRow>(
  sql: string,
  params: PostgresValue[] = [],
): Promise<T[]> {
  const client = transactionContext.getStore()?.client ?? getPool()
  const result = await client.query<T>(sql, params)

  return result.rows
}

export async function pgRun(
  sql: string,
  params: PostgresValue[] = [],
): Promise<{ changes: number }> {
  const client = transactionContext.getStore()?.client ?? getPool()
  const result = await client.query(sql, params)

  return { changes: result.rowCount ?? 0 }
}

export async function pgTransaction<T>(
  fn: () => Promise<T>,
): Promise<T> {
  const existingContext = transactionContext.getStore()

  if (existingContext) {
    const callbackCount = existingContext.afterCommit.length
    const savepoint =
      `ellipse_sp_${++existingContext.savepointCounter}`

    await existingContext.client.query(
      `SAVEPOINT ${savepoint}`,
    )

    try {
      const result = await fn()

      await existingContext.client.query(
        `RELEASE SAVEPOINT ${savepoint}`,
      )

      return result
    } catch (error) {
      existingContext.afterCommit.length = callbackCount
      await existingContext.client.query(
        `ROLLBACK TO SAVEPOINT ${savepoint}`,
      )

      await existingContext.client.query(
        `RELEASE SAVEPOINT ${savepoint}`,
      )

      throw error
    }
  }

  const client = await getPool().connect()

  try {
    await client.query('BEGIN')

    const context: PostgresTransactionContext = { client, savepointCounter: 0, afterCommit: [] }
    const result = await transactionContext.run(
      context,
      fn,
    )

    await client.query('COMMIT')
    for (const callback of context.afterCommit) setImmediate(callback)

    return result
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    throw error
  } finally {
    client.release()
  }
}

export function pgAfterCommit(callback: () => void): void {
  const context = transactionContext.getStore()
  if (context) context.afterCommit.push(callback)
  else setImmediate(callback)
}
