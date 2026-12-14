type SentryReact = typeof import('@sentry/react')

interface PendingError {
  error: unknown
  context?: Record<string, unknown>
}

const dsn = import.meta.env.VITE_SENTRY_DSN?.trim()
const pending: PendingError[] = []
let sentry: SentryReact | null = null

/**
 * Sentry is loaded as a separate chunk and only when a DSN exists, so the
 * marketing bundle stays small for anonymous visitors.
 */
export function initMonitoring(): void {
  if (!dsn) return

  void import('@sentry/react')
    .then((module) => {
      const parsedRate = Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? '0.1')
      module.init({
        dsn,
        environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
        release: `ellipse-web@${import.meta.env.VITE_APP_VERSION ?? '0.3.0'}`,
        integrations: [module.browserTracingIntegration()],
        tracesSampleRate: Number.isFinite(parsedRate) ? parsedRate : 0.1,
      })
      sentry = module
      for (const item of pending.splice(0)) {
        module.captureException(item.error, item.context ? { extra: item.context } : undefined)
      }
    })
    .catch(() => {
      // Monitoring is best-effort; the app must keep working without it.
    })
}

export function captureException(error: unknown, context?: Record<string, unknown>): void {
  if (!dsn) return
  if (sentry) {
    sentry.captureException(error, context ? { extra: context } : undefined)
    return
  }
  // Keep a few early errors until the chunk finishes loading.
  if (pending.length < 20) pending.push({ error, context })
}
