import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import cookieParser from 'cookie-parser'
import express from 'express'
import { ipKeyGenerator, rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { attachUser } from './auth.ts'
import { config } from './config.ts'
import { getOne, initDb, transaction } from './db.ts'
import { corsPolicy, errorHandler, originGuard, requestContext } from './http.ts'
import { HttpError } from './lib.ts'
import { authRouter } from './routes/auth.ts'
import { dashboardRouter } from './routes/dashboard.ts'
import { startupsRouter } from './routes/startups.ts'
import { filesRouter, uploadsRouter } from './routes/uploads.ts'
import { webhooksRouter } from './routes/webhooks.ts'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')

function securityHeaders() {
  // Allow the configured error-monitoring ingest origin (GlitchTip or
  // Sentry DSN host) without opening connectSrc to arbitrary hosts.
  let dsnOrigin: string | null = null
  if (config.sentry.dsn) {
    try {
      dsnOrigin = new URL(config.sentry.dsn).origin
    } catch {
      dsnOrigin = null
    }
  }
  return helmet({
    // The Vite dev server serves the SPA, so CSP is only meaningful when this
    // process also serves the production build.
    contentSecurityPolicy: config.isProduction
      ? {
          directives: {
            defaultSrc: ["'self'"],
            // Turnstile renders an iframe and calls its verification endpoint.
            scriptSrc: ["'self'", 'https://challenges.cloudflare.com'],
            styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
            imgSrc: ["'self'", 'data:', 'https:'],
            fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
            connectSrc: [
              "'self'",
              'https://challenges.cloudflare.com',
              // The browser DSN is inlined at build time, so the server cannot
              // always see it. Allow the configured ingest origin plus the
              // hosted Sentry/GlitchTip patterns.
              ...(dsnOrigin ? [dsnOrigin] : []),
              'https://*.sentry.io',
              'https://*.glitchtip.com',
            ],
            frameSrc: ['https://challenges.cloudflare.com'],
            objectSrc: ["'none'"],
            frameAncestors: ["'none'"],
            baseUri: ["'self'"],
            formAction: ["'self'"],
            upgradeInsecureRequests: [],
          },
        }
      : false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    // HSTS is meaningless on localhost and can poison a developer's browser.
    strictTransportSecurity: config.isProduction ? undefined : false,
  })
}

function apiLimiters() {
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // Signed-in traffic is limited per account so one reverse proxy or office
    // IP does not make every user share a single budget.
    keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip ?? ''),
    message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again shortly.' } },
  })

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // Reading the current session is cheap and happens on every page load.
    skip: (req) => req.method === 'GET',
    message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again shortly.' } },
  })

  const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many accounts created from this address. Try again later.',
      },
    },
  })

  // An attacker rotating IPs still cannot spray one account indefinitely.
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    skip: (req) => req.method !== 'POST',
    keyGenerator: (req) => {
      const email =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : 'unknown'
      return `${ipKeyGenerator(req.ip ?? '')}:${email}`
    },
    message: {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many sign-in attempts for this account. Try again in 15 minutes.',
      },
    },
  })

  // Independent of IP: a botnet cannot make more than 20 failed attempts
  // against one email address in 15 minutes.
  const accountLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    skip: (req) => req.method !== 'POST',
    keyGenerator: (req) => {
      const email =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
      return email || ipKeyGenerator(req.ip ?? '')
    },
    message: {
      error: {
        code: 'ACCOUNT_LOCKED',
        message: 'Too many failed attempts for this account. Try again in 15 minutes.',
      },
    },
  })

  // Password-reset email costs money. Cap requests per address; the service
  // adds a one-minute per-account cooldown to stop a single victim being
  // flooded from many IPs.
  const recoveryLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
    message: {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many password reset requests. Try again in 15 minutes.',
      },
    },
  })

  // Resending is idempotent on the server, but still cap it per account.
  const resendLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip ?? ''),
    message: {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many verification emails. Try again in an hour.',
      },
    },
  })

  // Uploads are expensive and permanent: cap them per account, not just per IP.
  const uploadLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => req.user?.id ?? 'anonymous',
    message: {
      error: {
        code: 'UPLOAD_RATE_LIMITED',
        message: 'Too many uploads. Try again in an hour.',
      },
    },
  })

  return {
    apiLimiter,
    authLimiter,
    registerLimiter,
    loginLimiter,
    accountLimiter,
    recoveryLimiter,
    resendLimiter,
    uploadLimiter,
  }
}

async function healthPayload() {
  let database = false
  let writable = false
  try {
    database = (await getOne<{ ok: number }>('SELECT 1 AS ok'))?.ok === 1
    // A read-only or full disk still answers SELECT 1. Taking and releasing a
    // write lock proves sessions and users can actually be persisted.
    await transaction(async () => { await getOne('SELECT 1') })
    writable = true
  } catch {
    writable = false
  }

  // Keep the public payload minimal: environment and schema are operational
  // details that do not need to be exposed to anonymous callers.
  return {
    ok: database && writable,
    service: 'ellipse-api',
    version: config.version,
    database,
    writable,
    uptimeSeconds: Math.floor(process.uptime()),
    time: new Date().toISOString(),
  }
}

export async function createApp(): Promise<express.Express> {
  await initDb()

  const app = express()
  app.set('trust proxy', config.trustProxy)
  app.disable('x-powered-by')

  app.use(requestContext)
  app.use(securityHeaders())
  app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    next()
  })
  app.use(corsPolicy)
  app.use(originGuard)

  // Stripe webhooks are signature-checked over the exact raw bytes, so this
  // parser must run before the JSON parser below.
  app.use('/api/webhooks', express.raw({ type: 'application/json', limit: '1mb' }), webhooksRouter)

  app.use(express.json({ limit: '2mb' }))
  app.use(express.urlencoded({ extended: false, limit: '2mb' }))
  app.use(cookieParser())
  app.use(attachUser)

  // Probes are cheap but public; keep them from being used as a free DB-load
  // amplifier while leaving enough headroom for 30-second container checks.
  app.use(
    '/api/health',
    rateLimit({
      windowMs: 60 * 1000,
      limit: 120,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: { code: 'RATE_LIMITED', message: 'Too many health checks.' } },
    }),
  )

  app.get('/api/health/live', (_req, res) => {
    res.json({
      ok: true,
      service: 'ellipse-api',
      version: config.version,
      uptimeSeconds: Math.floor(process.uptime()),
    })
  })

  app.get(['/api/health', '/api/health/ready'], async (_req, res) => {
    const payload = await healthPayload()
    res.status(payload.ok ? 200 : 503).json(payload)
  })

  // Authenticated and owner-dependent JSON must never be reused from a cache.
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    next()
  })

  const {
    apiLimiter,
    authLimiter,
    registerLimiter,
    loginLimiter,
    accountLimiter,
    recoveryLimiter,
    resendLimiter,
    uploadLimiter,
  } = apiLimiters()

  // GET /auth/me skips the strict credential limiter but still counts toward
  // the general API budget; POST login/register hit both.
  app.use('/api/auth/register', registerLimiter)
  app.use('/api/auth/login', loginLimiter, accountLimiter)
  app.use('/api/auth/forgot-password', recoveryLimiter)
  app.use('/api/auth/resend-verification', resendLimiter)
  app.use('/api/auth', authLimiter, apiLimiter, authRouter)
  app.use('/api/startups', apiLimiter, startupsRouter)
  app.use('/api/dashboard', apiLimiter, dashboardRouter)
  app.use('/api/uploads', uploadLimiter, apiLimiter, uploadsRouter)
  app.use('/api/files', apiLimiter, filesRouter)

  app.use('/uploads', (req, _res, next) => {
    let path = req.path
    try {
      path = decodeURIComponent(path)
    } catch {
      next(new HttpError(400, 'INVALID_FILE_PATH', 'The requested file path is invalid.'))
      return
    }
    if (path.toLowerCase().endsWith('.pdf') && !req.user) {
      next(new HttpError(401, 'UNAUTHORIZED', 'Please sign in to view this file.'))
      return
    }
    next()
  })

  app.use(
    '/uploads',
    express.static(config.uploadsDir, {
      maxAge: '30d',
      immutable: true,
      setHeaders: (res, path) => {
        res.setHeader('X-Content-Type-Options', 'nosniff')
        if (path.endsWith('.pdf')) {
          res.setHeader('Content-Disposition', 'attachment')
        }
      },
    }),
  )

  app.use('/api', (req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'API route not found.',
        requestId: req.requestId,
      },
    })
  })

  const distDir = resolve(root, 'dist')
  const indexFile = resolve(distDir, 'index.html')
  const indexHtml = existsSync(indexFile) ? readFileSync(indexFile, 'utf8') : null

  if (indexHtml) {
    app.use(
      express.static(distDir, {
        maxAge: '1h',
        setHeaders: (res, path) => {
          if (path.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache')
          }
        },
      }),
    )
    app.use((req, res, next) => {
      if (
        req.method === 'GET' &&
        !req.path.startsWith('/api') &&
        !req.path.startsWith('/uploads')
      ) {
        res.set('Cache-Control', 'no-cache').type('html').send(indexHtml)
        return
      }
      next()
    })
  }

  app.use(errorHandler)

  return app
}
