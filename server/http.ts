import { randomUUID } from 'node:crypto'
import type { ErrorRequestHandler, Request, RequestHandler, Response } from 'express'
import multer from 'multer'
import { config } from './config.ts'
import { HttpError } from './lib.ts'
import { log } from './logger.ts'
import { captureException } from './monitoring.ts'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * Attaches a request id that appears in logs, error envelopes, and the
 * `X-Request-Id` response header so a user report can be traced end to end.
 */
export const requestContext: RequestHandler = (req, res, next) => {
  const incoming = req.get('x-request-id')
  req.requestId =
    incoming && /^[A-Za-z0-9_-]{8,100}$/.test(incoming) ? incoming : `req_${randomUUID()}`
  res.setHeader('X-Request-Id', req.requestId)

  const startedAt = process.hrtime.bigint()
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000
    const path = req.originalUrl.split('?')[0] ?? req.path
    if (path === '/api/health' || path === '/api/health/live' || path === '/api/health/ready') {
      return
    }
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'
    log(level, 'http_request', {
      requestId: req.requestId,
      method: req.method,
      path,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 10) / 10,
      userId: req.user?.id ?? null,
    })
  })

  next()
}

function originOf(value: string): string | null {
  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

/** Development may fall back to 5174+ when 5173 is already in use. */
function isDevLoopbackOrigin(origin: string): boolean {
  if (config.isProduction) return false
  try {
    const url = new URL(origin)
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      ['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname)
    )
  } catch {
    return false
  }
}

function isAllowedOrigin(origin: string): boolean {
  return config.allowedOrigins.includes(origin) || isDevLoopbackOrigin(origin)
}

/**
 * Credentialed CORS for deployments where the SPA is served from a different
 * hostname than the API. Only declared origins receive the allow header, so
 * cookies cannot be read by arbitrary sites.
 */
export const corsPolicy: RequestHandler = (req, res, next) => {
  const origin = req.get('origin')
  const normalized = origin ? originOf(origin) : null
  const allowed = normalized !== null && isAllowedOrigin(normalized)

  if (origin && normalized) {
    res.setHeader('Vary', 'Origin')
  }
  if (allowed && normalized) {
    res.setHeader('Access-Control-Allow-Origin', normalized)
    res.setHeader('Access-Control-Allow-Credentials', 'true')
    res.setHeader(
      'Access-Control-Expose-Headers',
      'X-Request-Id, Idempotent-Replayed, RateLimit, RateLimit-Policy',
    )
  }

  if (req.method === 'OPTIONS') {
    if (origin && !allowed) {
      next(new HttpError(403, 'ORIGIN_NOT_ALLOWED', 'This origin is not allowed.'))
      return
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Accept, Idempotency-Key, X-Request-Id',
    )
    res.setHeader('Access-Control-Max-Age', '600')
    res.status(204).end()
    return
  }

  next()
}

/**
 * Browsers attach `Origin` to every unsafe request. Rejecting unknown origins
 * closes the remaining CSRF gap that SameSite=Lax does not cover (for example
 * a compromised sibling subdomain). Non-browser clients without Origin keep
 * working for mobile apps and server-to-server calls.
 */
export const originGuard: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    next()
    return
  }

  // Modern browsers label the request's relationship to the target. A
  // cross-site unsafe request is never legitimate here, even without Origin.
  const fetchSite = req.get('sec-fetch-site')
  if (fetchSite === 'cross-site') {
    next(new HttpError(403, 'ORIGIN_NOT_ALLOWED', 'Cross-site requests are not allowed.'))
    return
  }

  const origin = req.get('origin')
  if (!origin) {
    next()
    return
  }

  try {
    if (isAllowedOrigin(new URL(origin).origin)) {
      next()
      return
    }
  } catch {
    // Fall through to the rejection below.
  }

  // Log the mismatch: a wrong APP_ORIGIN looks exactly like a CSRF attempt and
  // is the most common cause of "login does nothing" after a deployment.
  log('warn', 'origin_rejected', {
    requestId: req.requestId,
    origin,
    allowedOrigins: config.allowedOrigins,
    method: req.method,
    path: req.originalUrl.split('?')[0] ?? req.path,
  })
  next(new HttpError(403, 'ORIGIN_NOT_ALLOWED', 'This origin is not allowed to perform that action.'))
}

function sqliteHttpError(error: unknown): HttpError | null {
  if (!(error instanceof Error)) return null
  const code = (error as { code?: string }).code
  if (!code?.startsWith('ERR_SQLITE')) return null

  if (/UNIQUE constraint failed: users\.email/i.test(error.message)) {
    return new HttpError(409, 'EMAIL_TAKEN', 'An account with this email already exists.')
  }
  if (/UNIQUE constraint failed: startups\.slug/i.test(error.message)) {
    return new HttpError(409, 'SLUG_TAKEN', 'That startup name is already in use. Try another name.')
  }
  if (/FOREIGN KEY constraint failed/i.test(error.message)) {
    return new HttpError(409, 'REFERENCE_CONFLICT', 'That record is still referenced and cannot be changed.')
  }
  if (/CHECK constraint failed/i.test(error.message)) {
    return new HttpError(400, 'CONSTRAINT_FAILED', 'The submitted data violates a database rule.')
  }
  if (/database is locked|SQLITE_BUSY/i.test(error.message)) {
    return new HttpError(503, 'DATABASE_BUSY', 'The service is busy. Please retry in a moment.')
  }
  if (/SQLITE_READONLY|SQLITE_FULL|SQLITE_IOERR|disk I\/O error|database or disk is full/i.test(error.message)) {
    return new HttpError(
      503,
      'STORAGE_UNAVAILABLE',
      'The database cannot be written right now. Check disk space and volume permissions.',
    )
  }
  return null
}

function sendError(
  res: Response,
  req: Request,
  status: number,
  code: string,
  message: string,
  details?: unknown,
): void {
  const payload: Record<string, unknown> = { code, message }
  if (details !== undefined) payload.details = details
  if (req.requestId) payload.requestId = req.requestId
  res.status(status).json({ error: payload })
}

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error)
    return
  }

  if (error instanceof HttpError) {
    sendError(res, req, error.status, error.code, error.message, error.details)
    return
  }

  if (error instanceof multer.MulterError) {
    const message =
      error.code === 'LIMIT_FILE_SIZE'
        ? `Files must be ${config.storage.maxUploadMb} MB or smaller.`
        : error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE'
          ? 'Upload exactly one file in the "file" field.'
          : 'The file could not be uploaded.'
    sendError(res, req, 400, error.code, message)
    return
  }

  const maybeHttpError = sqliteHttpError(error)
  if (maybeHttpError) {
    sendError(res, req, maybeHttpError.status, maybeHttpError.code, maybeHttpError.message)
    return
  }

  const bodyError = error as { type?: string }
  if (bodyError.type === 'entity.too.large') {
    sendError(res, req, 413, 'PAYLOAD_TOO_LARGE', 'The request body is too large.')
    return
  }
  if (bodyError.type === 'entity.parse.failed' || (error instanceof SyntaxError && 'body' in error)) {
    sendError(res, req, 400, 'INVALID_JSON', 'Invalid JSON body.')
    return
  }
  if (bodyError.type === 'encoding.unsupported') {
    sendError(res, req, 415, 'UNSUPPORTED_ENCODING', 'Unsupported request encoding.')
    return
  }

  log('error', 'unhandled_error', {
    requestId: req.requestId,
    method: req.method,
    path: req.originalUrl.split('?')[0] ?? req.path,
    error: error instanceof Error ? (error.stack ?? error.message) : String(error),
  })
  captureException(error, {
    requestId: req.requestId,
    method: req.method,
    path: req.originalUrl.split('?')[0] ?? req.path,
    userId: req.user?.id ?? null,
  })

  sendError(res, req, 500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.')
}
