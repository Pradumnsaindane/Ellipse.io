import { randomUUID } from 'node:crypto'
import { config } from '../config.ts'
import { getAll, nowIso, run } from '../db.ts'
import { log } from '../logger.ts'
import type { EmailContent } from './email-templates.ts'

interface OutboxRow {
  id: string
  to_email: string
  subject: string
  html: string
  text_body: string | null
  attempts: number
}

export interface EmailMessage extends EmailContent {
  to: string
}

/**
 * Transactional email is written to an outbox first. This means a slow or
 * failed email provider never blocks registration, funding, or help requests.
 * In development (no RESEND_API_KEY) messages are logged and marked skipped.
 */
export function queueEmail(message: EmailMessage): void {
  try {
    run(
      `INSERT INTO notification_outbox
        (id, to_email, subject, html, text_body, status, attempts, created_at)
       VALUES (?, ?, ?, ?, ?, 'pending', 0, ?)`,
      [
        `eml_${randomUUID()}`,
        message.to,
        message.subject,
        message.html,
        message.text,
        nowIso(),
      ],
    )
    // Defer until after the current transaction commits; otherwise the
    // provider could send an email for a write that later rolls back.
    setImmediate(() => {
      void flushOutbox().catch((error: unknown) => {
        log('warn', 'email_flush_failed', {
          error: error instanceof Error ? error.message : String(error),
        })
      })
    })
  } catch (error) {
    log('error', 'email_queue_failed', {
      error: error instanceof Error ? error.message : String(error),
    })
  }
}

/** Logs must not contain full recipient addresses or message bodies. */
function maskEmail(value: string): string {
  const at = value.indexOf('@')
  if (at <= 0) return '***'
  return `${value.slice(0, 1)}***${value.slice(at)}`
}

async function deliver(row: OutboxRow): Promise<void> {
  const apiKey = config.email.resendApiKey
  if (!apiKey) {
    log('info', 'email_dev_preview', {
      to: maskEmail(row.to_email),
      subject: row.subject,
      // Development has no provider: include enough text to click verification
      // and reset links. Scheduled sends never log bodies.
      ...(config.env === 'development'
        ? { preview: row.text_body?.slice(0, 1000) ?? '' }
        : {}),
    })
    run(
      `UPDATE notification_outbox SET status = 'skipped', sent_at = ?, last_error = ? WHERE id = ?`,
      [nowIso(), 'RESEND_API_KEY is not configured', row.id],
    )
    return
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: config.email.from,
      to: [row.to_email],
      subject: row.subject,
      html: row.html,
      text: row.text_body ?? undefined,
    }),
  })

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500)
    throw new Error(`Resend responded ${response.status}: ${detail}`)
  }

  const payload = (await response.json()) as { id?: string }
  run(
    `UPDATE notification_outbox
     SET status = 'sent', sent_at = ?, attempts = attempts + 1, provider_id = ?, last_error = NULL
     WHERE id = ?`,
    [nowIso(), payload.id ?? null, row.id],
  )
  log('info', 'email_sent', { to: maskEmail(row.to_email), providerId: payload.id ?? null })
}

/**
 * Drains a bounded batch. Failed sends retry up to five times; the unique
 * status/attempts columns make the worker safe to run on multiple instances.
 */
export async function flushOutbox(limit = 20): Promise<number> {
  const rows = getAll<OutboxRow>(
    `SELECT id, to_email, subject, html, text_body, attempts
     FROM notification_outbox
     WHERE status IN ('pending', 'failed') AND attempts < 5
     ORDER BY created_at
     LIMIT ?`,
    [limit],
  )

  let sent = 0
  for (const row of rows) {
    try {
      await deliver(row)
      sent += 1
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      run(
        `UPDATE notification_outbox
         SET status = 'failed', attempts = attempts + 1, last_error = ?
         WHERE id = ?`,
        [message.slice(0, 500), row.id],
      )
      log('warn', 'email_delivery_failed', { to: row.to_email, error: message })
    }
  }
  return sent
}

export function startOutboxWorker(intervalMs = 30_000): NodeJS.Timeout {
  const timer = setInterval(() => {
    void flushOutbox().catch((error: unknown) => {
      log('warn', 'email_worker_failed', {
        error: error instanceof Error ? error.message : String(error),
      })
    })
  }, intervalMs)
  timer.unref()
  return timer
}
