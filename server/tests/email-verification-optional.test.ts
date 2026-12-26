import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, rmSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

/**
 * Optional-verification mode (`EMAIL_VERIFICATION_REQUIRED=false`), tested in
 * its own process with an isolated database. The mandatory mode remains
 * covered by `api.test.ts` (flag unset there, so it defaults to required).
 * Real credentials from the developer's `.env` are blanked before any import
 * so nothing can call live services.
 */
process.env.NODE_ENV = 'test'
process.env.DATABASE_PATH = join(tmpdir(), `ellipse-optional-verify-${randomUUID()}.db`)
process.env.SEED_DEMO_DATA = 'false'
process.env.DEMO_MODE = 'false'
process.env.APP_ORIGIN = 'http://localhost:5173'
process.env.LOG_LEVEL = 'error'
process.env.EMAIL_VERIFICATION_REQUIRED = 'false'
process.env.RESEND_API_KEY = ''
process.env.SUPABASE_URL = ''
process.env.SUPABASE_SECRET_KEY = ''
process.env.STRIPE_SECRET_KEY = ''
process.env.STRIPE_WEBHOOK_SECRET = ''
process.env.TURNSTILE_SECRET_KEY = ''

const { createApp } = await import('../app.ts')
const { db } = await import('../db.ts')
const { config } = await import('../config.ts')

const app = await createApp()
const server = app.listen(0, '127.0.0.1')
await new Promise<void>((resolve, reject) => {
  server.once('listening', resolve)
  server.once('error', reject)
})
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
const databasePath = process.env.DATABASE_PATH

let founderCookie = ''
let investorCookie = ''
let startupId = ''

interface CallResult {
  status: number
  body: unknown
  cookie: string
}

async function call(
  path: string,
  options: {
    method?: string
    body?: unknown
    cookie?: string
    headers?: Record<string, string>
  } = {},
): Promise<CallResult> {
  const headers = new Headers(options.headers)
  if (options.body !== undefined) headers.set('content-type', 'application/json')
  if (options.cookie) headers.set('cookie', options.cookie)
  const response = await fetch(`${base}/api${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
  const text = await response.text()
  let body: unknown = null
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = text
    }
  }
  return {
    status: response.status,
    body,
    cookie: response.headers.getSetCookie()[0]?.split(';')[0] ?? '',
  }
}

function field<T>(value: unknown, ...path: string[]): T {
  let current: unknown = value
  for (const key of path) {
    if (current === null || typeof current !== 'object') {
      throw new Error(`Missing field ${path.join('.')}`)
    }
    current = (current as Record<string, unknown>)[key]
  }
  return current as T
}

/** Reads the latest token link from the outbox instead of mocking email. */
function latestEmailToken(to: string, path: string): string {
  const row = db
    .prepare(
      `SELECT text_body FROM notification_outbox
       WHERE to_email = ? AND text_body LIKE ? ORDER BY created_at DESC LIMIT 1`,
    )
    .get(to, `%${path}?token=%`) as { text_body: string } | undefined
  assert.ok(row, `no email queued for ${to}`)
  const match = new RegExp(`${path}\\?token=([A-Za-z0-9_-]+)`).exec(row.text_body)
  assert.ok(match, `no ${path} token in the email`)
  return match[1]
}

function outboxCount(to: string): number {
  const row = db
    .prepare('SELECT COUNT(*) AS n FROM notification_outbox WHERE to_email = ?')
    .get(to) as { n: number }
  return Number(row.n)
}

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()))
  db.close()
  for (const suffix of ['', '-wal', '-shm']) {
    rmSync(`${databasePath}${suffix}`, { force: true })
  }
})

test('the flag is parsed as optional mode and registration still starts unverified', async () => {
  assert.equal(config.emailVerificationRequired, false)
  const result = await call('/auth/register', {
    method: 'POST',
    body: { name: 'Opt Founder', email: 'founder@opt.dev', password: 'Password123!' },
  })
  assert.equal(result.status, 201)
  assert.equal(field(result.body, 'user', 'emailVerified'), false)
  founderCookie = result.cookie

  const me = await call('/auth/me', { cookie: founderCookie })
  assert.equal(me.status, 200)
  assert.equal(field(me.body, 'user', 'emailVerified'), false)
  assert.equal(field(me.body, 'emailVerificationRequired'), false)
})

test('unverified accounts can log in, publish, fund, and request help', async () => {
  const login = await call('/auth/login', {
    method: 'POST',
    body: { email: 'founder@opt.dev', password: 'Password123!' },
  })
  assert.equal(login.status, 200)
  founderCookie = login.cookie

  const created = await call('/startups', {
    method: 'POST',
    cookie: founderCookie,
    body: {
      name: 'Optional Verify Labs',
      tagline: 'Optional verification still keeps accounts secure.',
      description:
        'Optional Verify Labs proves unverified accounts can publish while verification stays available.',
      category: 'AI & ML',
      stage: 'Seed',
      fundingGoal: 10_000,
      currency: 'USD',
      status: 'published',
    },
  })
  assert.equal(created.status, 201)
  startupId = field(created.body, 'startup', 'id')

  const registered = await call('/auth/register', {
    method: 'POST',
    body: { name: 'Opt Investor', email: 'investor@opt.dev', password: 'Password123!' },
  })
  assert.equal(registered.status, 201)
  assert.equal(field(registered.body, 'user', 'emailVerified'), false)
  investorCookie = registered.cookie

  const funded = await call(`/startups/${startupId}/fund`, {
    method: 'POST',
    cookie: investorCookie,
    headers: { 'idempotency-key': 'opt-fund-key-0001' },
    body: { amount: 250, message: 'Backing you while verification is optional.' },
  })
  assert.equal(funded.status, 201)
  assert.equal(field(funded.body, 'funded'), 250)

  const help = await call(`/startups/${startupId}/help`, {
    method: 'POST',
    cookie: investorCookie,
    headers: { 'idempotency-key': 'opt-help-key-0001' },
    body: {
      kind: 'mentorship',
      message: 'Happy to help with go-to-market while verification is optional.',
      contactEmail: 'investor@opt.dev',
    },
  })
  assert.equal(help.status, 201)
})

test('authorization is unchanged: anonymous and non-owner access still denied', async () => {
  const anonCreate = await call('/startups', { method: 'POST', body: {} })
  assert.equal(anonCreate.status, 401)
  assert.equal(field(anonCreate.body, 'error', 'code'), 'UNAUTHORIZED')

  const anonFund = await call(`/startups/${startupId}/fund`, {
    method: 'POST',
    body: { amount: 100, message: '' },
  })
  assert.equal(anonFund.status, 401)

  const anonDashboard = await call('/dashboard')
  assert.equal(anonDashboard.status, 401)

  const nonOwnerPatch = await call(`/startups/${startupId}`, {
    method: 'PATCH',
    cookie: investorCookie,
    body: { tagline: 'A tagline that is long enough to be valid.' },
  })
  assert.equal(nonOwnerPatch.status, 403)
  assert.equal(field(nonOwnerPatch.body, 'error', 'code'), 'FORBIDDEN')

  const nonOwnerDelete = await call(`/startups/${startupId}`, {
    method: 'DELETE',
    cookie: investorCookie,
  })
  assert.equal(nonOwnerDelete.status, 403)
})

test('verification token flow and resend behavior are preserved', async () => {
  // Immediate resend is cooldown-suppressed but still answers ok, and queues nothing.
  const before = outboxCount('investor@opt.dev')
  const suppressed = await call('/auth/resend-verification', {
    method: 'POST',
    cookie: investorCookie,
  })
  assert.equal(suppressed.status, 200)
  assert.equal(outboxCount('investor@opt.dev'), before)

  // The original registration token still verifies the founder exactly once.
  const token = latestEmailToken('founder@opt.dev', '/verify-email')
  const verified = await call('/auth/verify-email', { method: 'POST', body: { token } })
  assert.equal(verified.status, 200)

  const me = await call('/auth/me', { cookie: founderCookie })
  assert.equal(field(me.body, 'user', 'emailVerified'), true)
  assert.equal(field(me.body, 'emailVerificationRequired'), false)

  const replay = await call('/auth/verify-email', { method: 'POST', body: { token } })
  assert.equal(replay.status, 400)
  assert.equal(field(replay.body, 'error', 'code'), 'INVALID_TOKEN')

  // Verified accounts: resend is a no-op that still answers ok.
  const investorToken = latestEmailToken('investor@opt.dev', '/verify-email')
  assert.equal(
    (await call('/auth/verify-email', { method: 'POST', body: { token: investorToken } })).status,
    200,
  )
  const investorBefore = outboxCount('investor@opt.dev')
  const noop = await call('/auth/resend-verification', {
    method: 'POST',
    cookie: investorCookie,
  })
  assert.equal(noop.status, 200)
  assert.equal(outboxCount('investor@opt.dev'), investorBefore)
})

test('logout still revokes the session', async () => {
  const logout = await call('/auth/logout', { method: 'POST', cookie: founderCookie })
  assert.equal(logout.status, 200)
  const me = await call('/auth/me', { cookie: founderCookie })
  assert.equal(field(me.body, 'user'), null)
})

test('invalid EMAIL_VERIFICATION_REQUIRED values are rejected at startup', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url))
  const rejectedPath = join(tmpdir(), `ellipse-optional-invalid-${randomUUID()}.db`)
  const result = spawnSync(process.execPath, ['server/index.ts'], {
    cwd: root,
    env: {
      NODE_ENV: 'test',
      EMAIL_VERIFICATION_REQUIRED: 'yes',
      DATABASE_PATH: rejectedPath,
      APP_ORIGIN: 'http://localhost:5173',
      LOG_LEVEL: 'error',
    },
    encoding: 'utf8',
    timeout: 20_000,
  })
  assert.ifError(result.error)
  assert.notEqual(result.status, 0)
  assert.match(String(result.stderr), /Invalid environment configuration/)
  assert.equal(existsSync(rejectedPath), false)
  rmSync(rejectedPath, { force: true })
})
