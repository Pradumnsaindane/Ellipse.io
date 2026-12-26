import { createHash } from 'node:crypto'
import { getOne, nowIso, run, transaction } from '../db.ts'
import { HttpError } from '../lib.ts'

interface IdempotencyRow {
  request_hash: string
  status: string
  response_status: number | null
  response_body: string | null
}

export interface IdempotentResult<T> {
  status: number
  body: T
  replayed: boolean
}

export interface IdempotentExecution<T> {
  status: number
  body: T
}

/**
 * Clients may send `Idempotency-Key` on money-moving or message-creating
 * requests. A retry with the same key and body replays the original response
 * instead of writing a second row.
 */
export async function withIdempotency<T>(options: {
  userId: string
  scope: string
  key: string | undefined
  payload: unknown
  execute: () => IdempotentExecution<T> | Promise<IdempotentExecution<T>>
}): Promise<IdempotentResult<T>> {
  const { key } = options
  if (!key) {
    const result = await options.execute()
    return { ...result, replayed: false }
  }

  const requestHash = hashPayload(options.payload)
  const existing = await find(options.userId, options.scope, key)
  if (existing) {
    return replay(existing, requestHash)
  }

  try {
    // The key row, the business write, and the stored response commit together.
    // A crash can therefore never record a funding pledge without its response
    // (or leave a completed key pointing at a rolled-back pledge).
    return await transaction(async () => {
      await run(
        `INSERT INTO idempotency_keys
          (user_id, scope, key, request_hash, status, created_at)
         VALUES (?, ?, ?, ?, 'processing', ?)`,
        [options.userId, options.scope, key, requestHash, nowIso()],
      )

      const result = await options.execute()
      await run(
        `UPDATE idempotency_keys
         SET status = 'completed', response_status = ?, response_body = ?, completed_at = ?
         WHERE user_id = ? AND scope = ? AND key = ?`,
        [
          result.status,
          JSON.stringify(result.body),
          nowIso(),
          options.userId,
          options.scope,
          key,
        ],
      )
      return { ...result, replayed: false }
    })
  } catch (error) {
    // A concurrent request may have inserted the same key first.
    if (isUniqueConstraint(error)) {
      const raced = await find(options.userId, options.scope, key)
      if (raced) return replay(raced, requestHash)
    }
    // Every other failure rolled back the key row, so a retry is allowed.
    throw error
  }
}

export function parseIdempotencyKey(value: string | undefined): string | undefined {
  if (!value) return undefined
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(value)) {
    throw new HttpError(
      400,
      'INVALID_IDEMPOTENCY_KEY',
      'Idempotency-Key must be 8-100 characters using letters, numbers, "_" or "-".',
    )
  }
  return value
}

async function find(userId: string, scope: string, key: string): Promise<IdempotencyRow | undefined> {
  return getOne<IdempotencyRow>(
    `SELECT request_hash, status, response_status, response_body
     FROM idempotency_keys WHERE user_id = ? AND scope = ? AND key = ?`,
    [userId, scope, key],
  )
}

function replay<T>(row: IdempotencyRow, requestHash: string): IdempotentResult<T> {
  if (row.request_hash !== requestHash) {
    throw new HttpError(
      409,
      'IDEMPOTENCY_KEY_REUSED',
      'This Idempotency-Key was already used with a different request body.',
    )
  }

  if (row.status === 'completed' && row.response_status !== null && row.response_body) {
    return {
      status: row.response_status,
      body: JSON.parse(row.response_body) as T,
      replayed: true,
    }
  }

  throw new HttpError(409, 'REQUEST_IN_PROGRESS', 'This request is already being processed.')
}

function hashPayload(payload: unknown): string {
  return createHash('sha256').update(stableStringify(payload)).digest('hex')
}

/** Deterministic JSON so object key order cannot change the hash. */
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  const record = value as Record<string, unknown>
  const keys = Object.keys(record).sort()
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`).join(',')}}`
}

function isUniqueConstraint(error: unknown): boolean {
  return (
    error instanceof Error &&
    (/UNIQUE constraint failed/i.test(error.message) ||
      'code' in error && (error as Error & { code?: string }).code === '23505')
  )
}
