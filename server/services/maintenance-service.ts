import { run } from '../db.ts'

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Keeps operational tables bounded. Runs hourly; each delete is indexed and
 * batched by time, so it never scans the full history.
 */
export async function runMaintenance(now = Date.now()): Promise<{
  idempotency: number
  outbox: number
  audit: number
}> {
  const idempotency = Number(
    (await run('DELETE FROM idempotency_keys WHERE created_at < ?', [
      new Date(now - 7 * DAY_MS).toISOString(),
    ])).changes,
  )
  const outbox = Number(
    (await run(
      `DELETE FROM notification_outbox
       WHERE status IN ('sent', 'skipped') AND created_at < ?`,
      [new Date(now - 30 * DAY_MS).toISOString()],
    )).changes,
  )
  const audit = Number(
    (await run('DELETE FROM audit_events WHERE created_at < ?', [
      new Date(now - 365 * DAY_MS).toISOString(),
    ])).changes,
  )
  return { idempotency, outbox, audit }
}
