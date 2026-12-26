import { randomUUID } from 'node:crypto'
import { nowIso, run } from '../db.ts'
import { log } from '../logger.ts'

export interface AuditContext {
  ip?: string
  userAgent?: string
}

export interface AuditEvent {
  actorId?: string | null
  action: string
  entityType: string
  entityId?: string | null
  metadata?: Record<string, unknown>
  context?: AuditContext
}

/**
 * Append-only security/business trail. Auditing must never break the request
 * it describes, so failures are logged and swallowed.
 */
export async function recordAudit(event: AuditEvent): Promise<void> {
  try {
    await run(
      `INSERT INTO audit_events
        (id, actor_id, action, entity_type, entity_id, metadata, ip, user_agent, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `aud_${randomUUID()}`,
        event.actorId ?? null,
        event.action,
        event.entityType,
        event.entityId ?? null,
        event.metadata ? JSON.stringify(event.metadata).slice(0, 4000) : null,
        event.context?.ip?.slice(0, 64) ?? null,
        event.context?.userAgent?.slice(0, 300) ?? null,
        nowIso(),
      ],
    )
  } catch (error) {
    log('error', 'audit_write_failed', {
      action: event.action,
      error: error instanceof Error ? error.message : String(error),
    })
  }
}

export function auditContext(req: {
  ip?: string
  get(header: string): string | undefined
}): AuditContext {
  return { ip: req.ip, userAgent: req.get('user-agent') }
}
