import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import cookieParser from 'cookie-parser'
import express, { type ErrorRequestHandler } from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import multer from 'multer'
import { attachUser } from './auth.ts'
import { db, getOne, initDb, run } from './db.ts'
import { HttpError } from './lib.ts'
import { authRouter } from './routes/auth.ts'
import { dashboardRouter } from './routes/dashboard.ts'
import { startupsRouter } from './routes/startups.ts'
import { uploadsDir, uploadsRouter } from './routes/uploads.ts'
import { seedIfEmpty } from './seed.ts'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const port = Number(process.env.PORT ?? 8787)

initDb()
run('DELETE FROM sessions WHERE expires_at < ?', [new Date().toISOString()])
if (seedIfEmpty()) {
  console.log('Created the initial Ellipse database.')
}

const app = express()
app.set('trust proxy', 1)
app.disable('x-powered-by')

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
)
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: true, limit: '2mb' }))
app.use(cookieParser())
app.use(attachUser)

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
  message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again shortly.' } },
})

app.get('/api/health', (_req, res) => {
  const database = getOne<{ ok: number }>('SELECT 1 AS ok')?.ok === 1
  res.status(database ? 200 : 503).json({
    ok: database,
    service: 'ellipse-api',
    database,
    time: new Date().toISOString(),
  })
})

app.use('/api/auth', authLimiter, authRouter)
app.use('/api/startups', apiLimiter, startupsRouter)
app.use('/api/dashboard', apiLimiter, dashboardRouter)
app.use('/api/uploads', apiLimiter, uploadsRouter)

app.use(
  '/uploads',
  express.static(uploadsDir, {
    maxAge: '30d',
    immutable: true,
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  }),
)

app.use('/api', (_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API route not found.' } })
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
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      res.set('Cache-Control', 'no-cache').type('html').send(indexHtml)
      return
    }
    next()
  })
}

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({
      error: { code: error.code, message: error.message, details: error.details },
    })
    return
  }

  if (error instanceof multer.MulterError) {
    const message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'Files must be 8 MB or smaller.'
        : 'The file could not be uploaded.'
    res.status(400).json({ error: { code: error.code, message } })
    return
  }

  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Invalid JSON body.' } })
    return
  }

  console.error(error)
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
  })
}

app.use(errorHandler)

const server = app.listen(port, () => {
  console.log(`Ellipse API listening on http://localhost:${port}`)
})

function shutdown(signal: string): void {
  console.log(`\n${signal} received, shutting down.`)
  server.close(() => {
    db.close()
    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
