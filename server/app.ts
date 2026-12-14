import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import cookieParser from 'cookie-parser'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { attachUser } from './auth.ts'
import { config } from './config.ts'
import { getOne, getSchemaVersion, initDb } from './db.ts'
import { corsPolicy, errorHandler, originGuard, requestContext } from './http.ts'
import { authRouter } from './routes/auth.ts'
import { dashboardRouter } from './routes/dashboard.ts'
import { startupsRouter } from './routes/startups.ts'
import { uploadsRouter } from './routes/uploads.ts'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')

function securityHeaders() {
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
              ...(config.sentry.dsn ? ['https://*.sentry.io'] : []),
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

  return { apiLimiter, authLimiter }
}

function healthPayload() {
  let database = false
  let schema = 'unknown'
  try {
    database = getOne<{ ok: number }>('SELECT 1 AS ok')?.ok === 1
    schema = getSchemaVersion()
  } catch {
    database = false
  }

  return {
    ok: database,
    service: 'ellipse-api',
    version: config.version,
    environment: config.env,
    database,
    schema,
    uptimeSeconds: Math.floor(process.uptime()),
    time: new Date().toISOString(),
  }
}

export function createApp(): express.Express {
  initDb()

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

  app.use(express.json({ limit: '2mb' }))
  app.use(express.urlencoded({ extended: false, limit: '2mb' }))
  app.use(cookieParser())
  app.use(attachUser)

  app.get('/api/health/live', (_req, res) => {
    res.json({
      ok: true,
      service: 'ellipse-api',
      version: config.version,
      uptimeSeconds: Math.floor(process.uptime()),
    })
  })

  app.get(['/api/health', '/api/health/ready'], (_req, res) => {
    const payload = healthPayload()
    res.status(payload.ok ? 200 : 503).json(payload)
  })

  // Authenticated and owner-dependent JSON must never be reused from a cache.
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    next()
  })

  const { apiLimiter, authLimiter } = apiLimiters()

  // GET /auth/me skips the strict credential limiter but still counts toward
  // the general API budget; POST login/register hit both.
  app.use('/api/auth', authLimiter, apiLimiter, authRouter)
  app.use('/api/startups', apiLimiter, startupsRouter)
  app.use('/api/dashboard', apiLimiter, dashboardRouter)
  app.use('/api/uploads', apiLimiter, uploadsRouter)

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
