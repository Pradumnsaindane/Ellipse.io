import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

// Session ids, password hashes, WAL files, and uploads must not be readable by
// other users on a shared host.
if (process.platform !== 'win32') {
  process.umask(0o077)
}

/** Absolute project root, independent of the shell's current directory. */
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const envFile = resolve(projectRoot, '.env')

/**
 * Load a local `.env` when present. Node's loader never overrides variables
 * that were already provided by the process manager or the shell. A malformed
 * file throws instead of being silently ignored.
 */
if (existsSync(envFile)) {
  process.loadEnvFile(envFile)
}

const nodeMajor = Number(process.versions.node.split('.')[0])
if (!Number.isFinite(nodeMajor) || nodeMajor < 24) {
  throw new Error(
    `Ellipse requires Node.js 24 or newer (node:sqlite + native TypeScript). This process is Node ${process.versions.node}.`,
  )
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(8787),
  /** Loopback by default in development; containers override with 0.0.0.0. */
  HOST: z.string().trim().optional(),

  /** Public origin used by the SPA and by links inside transactional email. */
  APP_ORIGIN: z.string().trim().optional(),
  /** Comma-separated allowlist for additional origins (www, preview deploys). */
  APP_ORIGINS: z.string().trim().optional(),

  DATABASE_PATH: z.string().trim().optional(),
  UPLOAD_DIR: z.string().trim().optional(),
  // 0 is safe by default; set 1 only behind exactly one trusted reverse proxy.
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
  SESSION_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  SEED_DEMO_DATA: z.enum(['true', 'false']).optional(),
  /** Auto-sign every visitor in as the demo founder; off by default in production. */
  DEMO_MODE: z.enum(['true', 'false']).optional(),
  DEMO_USER_EMAIL: z.string().trim().optional(),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  APP_VERSION: z.string().trim().default('0.2.0'),

  RESEND_API_KEY: z.string().trim().optional(),
  EMAIL_FROM: z.string().trim().default('Ellipse <hello@ellipse.dev>'),

  PAYMENTS_PROVIDER: z.enum(['manual', 'stripe']).default('manual'),
  STRIPE_SECRET_KEY: z.string().trim().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().trim().optional(),

  SENTRY_DSN: z.string().trim().optional(),
  SENTRY_ENVIRONMENT: z.string().trim().optional(),
  SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.1),

  S3_ENDPOINT: z.string().trim().optional(),
  S3_REGION: z.string().trim().optional(),
  S3_BUCKET: z.string().trim().optional(),
  S3_ACCESS_KEY_ID: z.string().trim().optional(),
  S3_SECRET_ACCESS_KEY: z.string().trim().optional(),
  S3_FORCE_PATH_STYLE: z.enum(['true', 'false']).default('true'),
  CDN_BASE_URL: z.string().trim().optional(),

  TURNSTILE_SECRET_KEY: z.string().trim().optional(),
  /** Present at build time for Vite; also mirrored at runtime for config checks. */
  VITE_TURNSTILE_SITE_KEY: z.string().trim().optional(),
})

const parsed = envSchema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid environment configuration:', JSON.stringify(parsed.error.flatten(), null, 2))
  throw new Error('Invalid environment configuration')
}

const env = parsed.data
const isProduction = env.NODE_ENV === 'production'
const demoMode = env.DEMO_MODE === 'true'

if (demoMode && isProduction) {
  throw new Error(
    'DEMO_MODE=true is not allowed in production: every visitor would share one account and could change real data. Set DEMO_MODE=false and use per-user sign-in.',
  )
}

if (isProduction && env.SEED_DEMO_DATA === 'true') {
  throw new Error(
    'SEED_DEMO_DATA=true is not allowed in production: it inserts known-password accounts into the live database. Create the first real account through /signup.',
  )
}

if (isProduction && env.TURNSTILE_SECRET_KEY && !env.VITE_TURNSTILE_SITE_KEY) {
  console.warn(
    'TURNSTILE_SECRET_KEY is set but VITE_TURNSTILE_SITE_KEY is missing at runtime. Build the frontend with the site key, or every protected form will fail with CAPTCHA_REQUIRED.',
  )
}

if (isProduction && env.VITE_TURNSTILE_SITE_KEY && !env.TURNSTILE_SECRET_KEY) {
  console.warn(
    'VITE_TURNSTILE_SITE_KEY is set but TURNSTILE_SECRET_KEY is missing. The widget renders but the server does not verify tokens.',
  )
}

if (isProduction && !env.RESEND_API_KEY) {
  console.warn(
    'RESEND_API_KEY is not set. Verification and password-reset emails are only written to the outbox, so new accounts cannot verify their email or recover a password. Configure Resend before accepting users.',
  )
}

function normalizeOrigin(value: string): string | null {
  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

const configuredOrigins = [env.APP_ORIGIN, ...(env.APP_ORIGINS?.split(',') ?? [])]
  .map((value) => value?.trim())
  .filter((value): value is string => Boolean(value))

const allowedOrigins = new Set<string>()
for (const origin of configuredOrigins) {
  const normalized = normalizeOrigin(origin)
  if (!normalized) {
    throw new Error(`APP_ORIGIN is not a valid URL: ${origin}`)
  }
  allowedOrigins.add(normalized)
}

/**
 * Production must declare its origin explicitly so the mutation guard can
 * reject cross-site form posts. Local development gets the usual Vite/API
 * origins automatically.
 */
if (isProduction && allowedOrigins.size === 0) {
  throw new Error('Set APP_ORIGIN (for example https://ellipse.io) when NODE_ENV=production')
}

if (!isProduction) {
  for (const origin of [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    `http://localhost:${env.PORT}`,
    `http://127.0.0.1:${env.PORT}`,
  ]) {
    allowedOrigins.add(origin)
  }
}

const appUrl = configuredOrigins[0] ? normalizeOrigin(configuredOrigins[0]) : 'http://localhost:5173'

if (isProduction && appUrl && !appUrl.startsWith('https://')) {
  console.warn(
    'APP_ORIGIN is not HTTPS in production. Secure session cookies will be rejected by browsers; terminate TLS before accepting sign-ins.',
  )
}

if (isProduction && appUrl && /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(new URL(appUrl).hostname)) {
  console.warn(
    'APP_ORIGIN points at localhost in production. Sign-in POSTs from the public domain will be rejected with 403 ORIGIN_NOT_ALLOWED.',
  )
}



const seedDemoData =
  env.SEED_DEMO_DATA === undefined ? !isProduction || demoMode : env.SEED_DEMO_DATA === 'true'

if (env.PAYMENTS_PROVIDER === 'stripe' && !env.STRIPE_SECRET_KEY) {
  console.warn('PAYMENTS_PROVIDER=stripe requires STRIPE_SECRET_KEY; falling back to manual pledges.')
}

const storageFields = [
  env.S3_ENDPOINT,
  env.S3_BUCKET,
  env.S3_ACCESS_KEY_ID,
  env.S3_SECRET_ACCESS_KEY,
  env.CDN_BASE_URL,
]
const storageEnabled = storageFields.every(Boolean)
if (!storageEnabled && storageFields.some(Boolean)) {
  console.warn(
    'Object storage is partially configured. Set S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, and CDN_BASE_URL together; using local disk.',
  )
}

export const config = Object.freeze({
  env: env.NODE_ENV,
  isProduction,
  isTest: env.NODE_ENV === 'test',
  port: env.PORT,
  host: env.HOST ?? (isProduction ? '0.0.0.0' : '127.0.0.1'),
  appUrl: appUrl ?? 'http://localhost:5173',
  allowedOrigins: Object.freeze([...allowedOrigins]),
  trustProxy: env.TRUST_PROXY,
  sessionDays: env.SESSION_DAYS,
  root: projectRoot,
  databasePath: resolve(projectRoot, env.DATABASE_PATH ?? 'server/data/ellipse.db'),
  uploadsDir: resolve(projectRoot, env.UPLOAD_DIR ?? 'server/uploads'),
  seedDemoData,
  demoMode,
  demoUserEmail: (env.DEMO_USER_EMAIL || 'maya@ellipse.dev').toLowerCase(),
  logLevel: env.LOG_LEVEL,
  version: env.APP_VERSION,
  email: Object.freeze({
    resendApiKey: env.RESEND_API_KEY,
    from: env.EMAIL_FROM,
  }),
  payments: Object.freeze({
    provider: env.STRIPE_SECRET_KEY ? env.PAYMENTS_PROVIDER : 'manual',
    stripeSecretKey: env.STRIPE_SECRET_KEY,
    stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
  }),
  sentry: Object.freeze({
    dsn: env.SENTRY_DSN || undefined,
    environment: env.SENTRY_ENVIRONMENT || env.NODE_ENV,
    tracesSampleRate: env.SENTRY_TRACES_SAMPLE_RATE,
  }),
  storage: Object.freeze({
    enabled: storageEnabled,
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION || 'auto',
    bucket: env.S3_BUCKET,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    forcePathStyle: env.S3_FORCE_PATH_STYLE === 'true',
    cdnBaseUrl: (env.CDN_BASE_URL ?? '').replace(/\/+$/, ''),
  }),
  turnstile: Object.freeze({
    secretKey: env.TURNSTILE_SECRET_KEY || undefined,
  }),
})

export type AppConfig = typeof config
