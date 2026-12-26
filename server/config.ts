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
  DATABASE_URL: z.string().trim().url().or(z.literal('')).optional().transform((value) => value || undefined),
  ELLIPSE_SQLITE_ADMIN_MODE: z.enum(['true', 'false']).optional(),
  UPLOAD_DIR: z.string().trim().optional(),
  ALLOW_EMPTY_PRODUCTION_DATABASE: z.enum(['true', 'false']).default('false'),
  // 0 is safe by default; set 1 only behind exactly one trusted reverse proxy.
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
  SESSION_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  SEED_DEMO_DATA: z.enum(['true', 'false']).optional(),
  /** Auto-sign every visitor in as the demo founder; off by default in production. */
  DEMO_MODE: z.enum(['true', 'false']).optional(),
  DEMO_USER_EMAIL: z.string().trim().optional(),
  /**
   * Temporary escape hatch: when exactly 'false', unverified accounts may use
   * the routes normally gated by requireVerifiedEmail. Unset/'true' (the
   * default) keeps verification mandatory. Any other value is rejected.
   */
  EMAIL_VERIFICATION_REQUIRED: z.enum(['true', 'false']).optional(),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  APP_VERSION: z.string().trim().default('0.2.0'),

  RESEND_API_KEY: z.string().trim().optional(),
  EMAIL_FROM: z.string().trim().default('Ellipse <hello@ellipse.dev>'),

  PAYMENTS_PROVIDER: z.enum(['manual', 'stripe']).default('manual'),
  STRIPE_SECRET_KEY: z.string().trim().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().trim().optional(),

  // Sentry-compatible DSNs (GlitchTip or Sentry). Blank disables reporting.
  SENTRY_DSN: z.string().trim().optional(),
  SENTRY_ENVIRONMENT: z.string().trim().optional(),
  // Performance tracing stays off by default to protect free-tier quotas.
  SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0),

  // Supabase Storage (private bucket). The secret key is server-only.
  SUPABASE_URL: z.string().trim().optional(),
  SUPABASE_SECRET_KEY: z.string().trim().optional(),
  SUPABASE_STORAGE_BUCKET: z.string().trim().default('ellipse-uploads'),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().min(1).max(25).default(5),

  TURNSTILE_SECRET_KEY: z.string().trim().optional(),
  TURNSTILE_ALLOWED_HOSTNAMES: z.string().trim().optional(),
  /** Present at build time for Vite; also mirrored at runtime for config checks. */
  VITE_TURNSTILE_SITE_KEY: z.string().trim().optional(),
})

const parsed = envSchema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid environment configuration:', JSON.stringify(parsed.error.flatten(), null, 2))
  throw new Error('Invalid environment configuration')
}

const env = parsed.data
const sqliteAdminMode =
  env.ELLIPSE_SQLITE_ADMIN_MODE === 'true' &&
  /(?:^|[/\\])scripts[/\\](?:seed|reset-db)\.mjs$/.test(process.argv[1] ?? '')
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

/** Defaults to true; only the exact string 'false' makes verification optional. */
const emailVerificationRequired = env.EMAIL_VERIFICATION_REQUIRED !== 'false'

if (isProduction && !emailVerificationRequired) {
  console.warn(
    'EMAIL_VERIFICATION_REQUIRED=false: email verification is OPTIONAL in production — unverified accounts can publish startups, fund founders, and request help. This is a temporary measure; set EMAIL_VERIFICATION_REQUIRED=true once email delivery is fixed.',
  )
}

function normalizeOrigin(value: string): string | null {
  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase()
  return (
    normalized === 'localhost' ||
    normalized.endsWith('.localhost') ||
    normalized === '::1' ||
    normalized === '[::1]' ||
    /^127(?:\.\d{1,3}){3}$/.test(normalized)
  )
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

if (
  isProduction &&
  configuredOrigins.some((origin) => {
    const normalized = normalizeOrigin(origin)
    if (!normalized) return true
    const url = new URL(normalized)
    return url.protocol !== 'https:' || isLoopbackHostname(url.hostname)
  })
) {
  throw new Error(
    'APP_ORIGIN and APP_ORIGINS must contain only public HTTPS origins in production; localhost and loopback origins are not allowed.',
  )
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

const seedDemoData =
  env.SEED_DEMO_DATA === undefined ? !isProduction || demoMode : env.SEED_DEMO_DATA === 'true'

const stripeEnabled =
  env.PAYMENTS_PROVIDER === 'stripe' && Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET)
if (env.PAYMENTS_PROVIDER === 'stripe' && !stripeEnabled) {
  if (isProduction) {
    // Selecting Stripe is an explicit operational decision; booting anyway
    // would silently record manual pledges while the UI implies real charges.
    throw new Error(
      'PAYMENTS_PROVIDER=stripe requires STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in production. Set both secrets, or use PAYMENTS_PROVIDER=manual.',
    )
  }
  console.warn(
    'PAYMENTS_PROVIDER=stripe requires STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET; falling back to manual pledges.',
  )
}

const supabaseConfigured = Boolean(
  env.SUPABASE_URL && env.SUPABASE_SECRET_KEY && env.SUPABASE_STORAGE_BUCKET,
)
if (isProduction) {
  // Partial cloud-storage configuration must never silently downgrade to
  // local disk in production: files would split across backends or land on
  // ephemeral storage. Entirely unconfigured is a supported deployment
  // (local disk on a persistent volume) and only warns.
  if ((env.SUPABASE_URL || env.SUPABASE_SECRET_KEY) && !supabaseConfigured) {
    throw new Error(
      'SUPABASE_URL, SUPABASE_SECRET_KEY and SUPABASE_STORAGE_BUCKET must be set together in production (or leave them unset to use local disk).',
    )
  }
  if (env.SUPABASE_URL) {
    try {
      new URL(env.SUPABASE_URL)
    } catch {
      throw new Error('SUPABASE_URL is not a valid URL')
    }
  }
  if (!env.SUPABASE_URL && !env.SUPABASE_SECRET_KEY) {
    console.warn(
      'Supabase Storage is not configured: uploads will use local disk. Ensure UPLOAD_DIR is persistent storage in production.',
    )
  }
} else if (!supabaseConfigured && (env.SUPABASE_URL || env.SUPABASE_SECRET_KEY)) {
  console.warn(
    'Supabase Storage is partially configured. Set SUPABASE_URL, SUPABASE_SECRET_KEY and SUPABASE_STORAGE_BUCKET together; using local disk.',
  )
}

const turnstileAllowedHostnames = (env.TURNSTILE_ALLOWED_HOSTNAMES ?? '')
  .split(',')
  .map((value) => value.trim().toLowerCase())
  .filter(Boolean)

if (
  isProduction &&
  turnstileAllowedHostnames.some((hostname) => isLoopbackHostname(hostname))
) {
  throw new Error(
    'TURNSTILE_ALLOWED_HOSTNAMES cannot contain localhost or loopback hostnames in production.',
  )
}

if (isProduction) {
  if (!env.DATABASE_URL && !sqliteAdminMode) {
    throw new Error('DATABASE_URL is required in production. PostgreSQL is the production database; SQLite fallback is disabled.')
  }
  if (env.ALLOW_EMPTY_PRODUCTION_DATABASE === 'true') {
    console.warn(
      'ALLOW_EMPTY_PRODUCTION_DATABASE=true: production may initialize an empty SQLite database. Unset this after an intentional first-time bootstrap.',
    )
  }

  // Email verification and password reset are core auth flows: without a
  // working sender, new accounts can never verify and nobody can recover a
  // password. Refuse to boot instead of silently outbox-ing those emails.
  if (!env.RESEND_API_KEY) {
    throw new Error(
      'RESEND_API_KEY is required in production: email verification and password-reset delivery depend on it.',
    )
  }
  if (!env.EMAIL_FROM?.trim()) {
    throw new Error(
      'EMAIL_FROM is required in production: set it to a verified sender address (see docs/API-KEYS.md).',
    )
  }

  // CAPTCHA is optional, but a half-configured Turnstile is worse than none:
  // secret-only makes every protected form fail, site-key-only verifies
  // nothing. When enabled, both halves and an explicit hostname allowlist
  // are required.
  const hasTurnstileSecret = Boolean(env.TURNSTILE_SECRET_KEY)
  const hasTurnstileSiteKey = Boolean(env.VITE_TURNSTILE_SITE_KEY)
  if (hasTurnstileSecret !== hasTurnstileSiteKey) {
    throw new Error(
      'TURNSTILE_SECRET_KEY and VITE_TURNSTILE_SITE_KEY must be set together in production (or leave both unset to disable CAPTCHA). Remember the site key is baked in at frontend build time.',
    )
  }
  if (hasTurnstileSecret) {
    if (turnstileAllowedHostnames.length === 0) {
      throw new Error(
        'TURNSTILE_ALLOWED_HOSTNAMES is required in production when Turnstile is enabled: list every hostname the widget runs on (for example your production domain).',
      )
    }
    const malformed = turnstileAllowedHostnames.some(
      (host) => !/^[a-z0-9.-]+$/.test(host) || host.startsWith('.') || host.endsWith('.'),
    )
    if (malformed) {
      throw new Error(
        'TURNSTILE_ALLOWED_HOSTNAMES contains an entry that is not a bare hostname (no scheme, port, wildcard, or path).',
      )
    }
  } else {
    console.warn(
      'Turnstile CAPTCHA is disabled in production (TURNSTILE_SECRET_KEY and VITE_TURNSTILE_SITE_KEY are not set).',
    )
  }

  // Monitoring stays non-blocking by policy, but a production boot must say
  // so plainly. The frontend DSN is separate and baked in at build time.
  if (!env.SENTRY_DSN) {
    console.warn(
      'SENTRY_DSN is not set: backend error monitoring (GlitchTip/Sentry) is disabled. Frontend monitoring is configured separately at build time via VITE_SENTRY_DSN.',
    )
  }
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
  databasePath: resolve(
    projectRoot,
    env.DATABASE_PATH ?? (isProduction ? '/var/data/ellipse.db' : 'server/data/ellipse.db'),
  ),
  databaseDriver: sqliteAdminMode
    ? 'sqlite'
    : (isProduction || Boolean(env.DATABASE_URL) ? 'postgres' : 'sqlite'),
  databaseUrl: env.DATABASE_URL,
  uploadsDir: resolve(projectRoot, env.UPLOAD_DIR ?? 'server/uploads'),
  allowEmptyProductionDatabase: env.ALLOW_EMPTY_PRODUCTION_DATABASE === 'true',
  seedDemoData,
  demoMode,
  emailVerificationRequired,
  demoUserEmail: (env.DEMO_USER_EMAIL || 'maya@ellipse.dev').toLowerCase(),
  logLevel: env.LOG_LEVEL,
  version: env.APP_VERSION,
  email: Object.freeze({
    resendApiKey: env.RESEND_API_KEY,
    from: env.EMAIL_FROM,
  }),
  payments: Object.freeze({
    // Stripe checkout only activates when the provider is selected AND both
    // the secret key and webhook secret are present; otherwise manual pledges.
    provider: stripeEnabled ? 'stripe' : 'manual',
    stripeEnabled,
    stripeSecretKey: env.STRIPE_SECRET_KEY,
    stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
  }),
  sentry: Object.freeze({
    dsn: env.SENTRY_DSN || undefined,
    environment: env.SENTRY_ENVIRONMENT || env.NODE_ENV,
    tracesSampleRate: env.SENTRY_TRACES_SAMPLE_RATE,
  }),
  storage: Object.freeze({
    enabled: supabaseConfigured,
    supabaseUrl: (env.SUPABASE_URL ?? '').replace(/\/+$/, ''),
    supabaseSecretKey: env.SUPABASE_SECRET_KEY,
    bucket: env.SUPABASE_STORAGE_BUCKET,
    maxUploadMb: env.MAX_UPLOAD_SIZE_MB,
  }),
  turnstile: Object.freeze({
    secretKey: env.TURNSTILE_SECRET_KEY || undefined,
    allowedHostnames: Object.freeze(turnstileAllowedHostnames),
  }),
})

export type AppConfig = typeof config
