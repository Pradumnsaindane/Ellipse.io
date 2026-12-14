import * as Sentry from '@sentry/node'
import { config } from './config.ts'

let active = false

/**
 * Error reporting is opt-in: without SENTRY_DSN the process logs to stdout only
 * and never attempts a network call. Initialise this before the app is built.
 */
export function initMonitoring(): void {
  if (!config.sentry.dsn) return

  Sentry.init({
    dsn: config.sentry.dsn,
    environment: config.sentry.environment,
    release: `ellipse-api@${config.version}`,
    tracesSampleRate: config.sentry.tracesSampleRate,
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
