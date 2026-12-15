type SentryReact = typeof import('@sentry/react')

interface PendingError {
  error: unknown
  context?: Record<string, unknown>
}

const dsn = import.meta.env.VITE_SENTRY_DSN?.trim()
const pending: PendingError[] = []
let sentry: SentryReact | null = null
let started = false

/** Keeps the URL origin and path while dropping query and fragment data. */
function scrubUrl(url: string): string {
  try {
    const parsed = new URL(url, window.location.origin)
    return `${parsed.origin}${parsed.pathname}`
  } catch {
    return ''
  }
}

/**
 * Sentry-compatible monitoring (GlitchTip or Sentry), loaded as a separate
 * chunk and only when a DSN exists, so the marketing bundle stays small for
 * anonymous visitors. Performance tracing is off unless explicitly sampled.
 */
export function initMonitoring(): void {
  if (!dsn || started) return
  started = true

  void import('@sentry/react')
    .then((module) => {
      const parsedRate = Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? '0')
      const tracesSampleRate = Number.isFinite(parsedRate) ? parsedRate : 0
      module.init({
        dsn,
        environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
        release: `ellipse-web@${import.meta.env.VITE_APP_VERSION ?? '0.3.0'}`,
        integrations: tracesSampleRate > 0 ? [module.browserTracingIntegration()] : [],
        tracesSampleRate,
        dataCollection: {
          userInfo: false,
          cookies: false,
          httpHeaders: false,
          httpBodies: [],
          urlQueryParams: false,
        },
        beforeSend(event) {
          if (event.request?.url) event.request.url = scrubUrl(event.request.url)
          delete event.request?.cookies
          delete event.request?.headers
          delete event.request?.data
          delete event.request?.query_string
          if (event.user) {
            delete event.user.ip_address
            delete event.user.email
            delete event.user.username
            delete event.user.name
          }
          return event
        },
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
