import * as Sentry from '@sentry/node'
import { config } from './config.ts'

let active = false

const SENSITIVE_KEY = /pass(word)?|token|secret|authorization|cookie|api[-_]?key|session/i

/** Recursively drops credential-shaped keys from event payloads. */
function scrub(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) return value.map((item) => scrub(item, depth + 1))
  const out: Record<string, unknown> = {}
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY.test(key)) {
      out[key] = '[Filtered]'
    } else {
      out[key] = scrub(entry, depth + 1)
    }
  }
  return out
}

export function scrubMonitoringEvent(event: Sentry.ErrorEvent): Sentry.ErrorEvent {
  if (event.request) {
    delete event.request.cookies
    delete event.request.headers
    delete event.request.data
    delete event.request.query_string
    delete event.request.env
  }
  if (event.user) delete event.user.ip_address
  if (event.extra) event.extra = scrub(event.extra) as typeof event.extra
  if (event.contexts) event.contexts = scrub(event.contexts) as typeof event.contexts
  return event
}

/**
 * Error reporting is opt-in: without SENTRY_DSN (a GlitchTip or Sentry DSN)
 * the process logs to stdout only and never attempts a network call.
 * Initialise this before the app is built (see instrument.ts). Initialising
 * twice is a no-op.
 */
export function initMonitoring(): void {
  if (active || !config.sentry.dsn) return

  Sentry.init({
    dsn: config.sentry.dsn,
    environment: config.sentry.environment,
    release: `ellipse-api@${config.version}`,
    tracesSampleRate: config.sentry.tracesSampleRate,
    dataCollection: { userInfo: false },
    beforeSend: scrubMonitoringEvent,
  })
  active = true
}

export function isMonitoringEnabled(): boolean {
  return active
}

export interface ErrorContext {
  requestId?: string
  method?: string
  path?: string
  userId?: string | null
}

export function captureException(error: unknown, context: ErrorContext = {}): void {
  if (!active) return

  Sentry.withScope((scope) => {
    if (context.requestId) scope.setTag('request_id', context.requestId)
    if (context.method) scope.setTag('http.method', context.method)
    if (context.path) scope.setTag('http.path', context.path)
    if (context.userId) scope.setUser({ id: context.userId })
    Sentry.captureException(error)
  })
}

/** Called during shutdown so queued events are not lost. */
export async function flushMonitoring(timeoutMs = 2_000): Promise<void> {
  if (!active) return
  try {
    await Sentry.flush(timeoutMs)
  } catch {
    // Monitoring must never prevent the process from exiting.
  }
}
