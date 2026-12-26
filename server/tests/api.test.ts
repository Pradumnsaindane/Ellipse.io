import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { rmSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

/**
 * The app and database are imported dynamically after these variables are set,
 * so the test run always gets an isolated SQLite file and never seeds demo data.
 */
process.env.NODE_ENV = 'test'
process.env.DATABASE_PATH = join(tmpdir(), `ellipse-api-${randomUUID()}.db`)
process.env.SEED_DEMO_DATA = 'false'
process.env.DEMO_MODE = 'false'
process.env.APP_ORIGIN = 'http://localhost:5173'
process.env.LOG_LEVEL = 'error'
// Config loads the real `.env`; blanking here (before any import) keeps the
// suite on local disk / outbox-only / manual pledges and guarantees no test
// can ever call the developer's live Supabase, Resend, or Stripe accounts.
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

const address = server.address() as AddressInfo
const base = `http://127.0.0.1:${address.port}`
const databasePath = process.env.DATABASE_PATH

let founderCookie = ''
let investorCookie = ''
let startupId = ''
let startupSlug = ''
let pledgeId = ''
let helpId = ''

interface CallResult {
  status: number
  headers: Headers
  body: unknown
  cookie: string
}

async function call(
  path: string,
  options: { method?: string; body?: unknown; cookie?: string; headers?: Record<string, string> } = {},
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
    headers: response.headers,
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

/** Existing accounts are grandfathered by migration 003; tests skip the inbox. */
function markEmailVerified(email: string): void {
  db.prepare('UPDATE users SET email_verified_at = ? WHERE email = ?').run(
    new Date().toISOString(),
    email,
  )
}

/** Reads the latest token link from the outbox instead of mocking email. */
function latestEmailToken(to: string, path: string): string {
  const row = db
    .prepare(
      `SELECT text_body FROM notification_outbox
       WHERE to_email = ? ORDER BY created_at DESC LIMIT 1`,
    )
    .get(to) as { text_body: string } | undefined
  assert.ok(row, `no email queued for ${to}`)
  const match = new RegExp(`${path}\\?token=([A-Za-z0-9_-]+)`).exec(row.text_body)
  assert.ok(match, `no ${path} token in the email`)
  return match[1]
}

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()))
  db.close()
  for (const suffix of ['', '-wal', '-shm']) {
    rmSync(`${databasePath}${suffix}`, { force: true })
  }
})

test('health endpoints report database and writable readiness', async () => {
  const live = await call('/health/live')
  assert.equal(live.status, 200)
  assert.equal(field(live.body, 'ok'), true)

  const ready = await call('/health/ready')
  assert.equal(ready.status, 200)
  assert.equal(field(ready.body, 'database'), true)
  assert.equal(field(ready.body, 'writable'), true)
})

test('protected routes reject anonymous requests with a request id', async () => {
  const result = await call('/dashboard')
  assert.equal(result.status, 401)
  assert.equal(field(result.body, 'error', 'code'), 'UNAUTHORIZED')
  assert.ok(field<string>(result.body, 'error', 'requestId').startsWith('req_'))
})

test('registration validates input and issues a secure session cookie', async () => {
  const invalid = await call('/auth/register', {
    method: 'POST',
    body: { name: 'M', email: 'not-an-email', password: 'short' },
  })
  assert.equal(invalid.status, 400)
  assert.equal(field(invalid.body, 'error', 'code'), 'VALIDATION_ERROR')

  const result = await call('/auth/register', {
    method: 'POST',
    body: { name: 'Maya Test', email: 'maya@test.dev', password: 'Password123!' },
  })
  assert.equal(result.status, 201)
  assert.equal(field(result.body, 'user', 'email'), 'maya@test.dev')
  assert.match(result.cookie, /^ellipse_session=/)
  assert.equal(field(result.body, 'user', 'emailVerified'), false)
  founderCookie = result.cookie
  markEmailVerified('maya@test.dev')

  const me = await call('/auth/me', { cookie: founderCookie })
  assert.equal(me.status, 200)
  assert.equal(field(me.body, 'user', 'name'), 'Maya Test')

  const duplicate = await call('/auth/register', {
    method: 'POST',
    body: { name: 'Maya Again', email: 'MAYA@test.dev', password: 'Password123!' },
  })
  assert.equal(duplicate.status, 409)
  assert.equal(field(duplicate.body, 'error', 'code'), 'EMAIL_TAKEN')

  const { registerUser } = await import('../services/auth-service.ts')
  const concurrent = await Promise.allSettled(
    ['First', 'Second'].map((name) =>
      registerUser({
        name: `${name} Applicant`,
        email: 'race@test.dev',
        password: 'Password123!',
      }),
    ),
  )
  assert.equal(concurrent.filter((result) => result.status === 'fulfilled').length, 1)
  assert.equal(concurrent.filter((result) => result.status === 'rejected').length, 1)
  assert.equal(
    Number((db.prepare('SELECT COUNT(*) AS total FROM users WHERE email = ?').get('race@test.dev') as { total: number }).total),
    1,
  )
})

test('unverified accounts must confirm their email before publishing, funding, or help', async () => {
  const registered = await call('/auth/register', {
    method: 'POST',
    body: { name: 'Una Verified', email: 'unverified@test.dev', password: 'Password123!' },
  })
  assert.equal(registered.status, 201)
  assert.equal(field(registered.body, 'user', 'emailVerified'), false)
  const cookie = registered.cookie

  const startupBody = {
    name: 'Verify Gate Labs',
    tagline: 'A verification test startup with a clear tagline.',
    description:
      'Verify Gate Labs proves that email verification gates publishing without breaking the rest of the account.',
    category: 'AI & ML',
    stage: 'Seed',
    fundingGoal: 10_000,
    currency: 'USD',
    status: 'draft',
  }

  const blocked = await call('/startups', {
    method: 'POST',
    cookie,
    body: startupBody,
  })
  assert.equal(blocked.status, 403)
  assert.equal(field(blocked.body, 'error', 'code'), 'EMAIL_NOT_VERIFIED')

  // The gate runs before body parsing and startup lookup, so a missing id
  // still proves funding and help are closed to unverified accounts.
  for (const path of ['/startups/stp_missing/fund', '/startups/stp_missing/help']) {
    const denied = await call(path, { method: 'POST', cookie, body: {} })
    assert.equal(denied.status, 403, path)
    assert.equal(field(denied.body, 'error', 'code'), 'EMAIL_NOT_VERIFIED')
  }

  const token = latestEmailToken('unverified@test.dev', '/verify-email')
  const verificationAttempts = await Promise.all(
    [0, 1].map(() => call('/auth/verify-email', { method: 'POST', body: { token } })),
  )
  assert.deepEqual(
    verificationAttempts.map((response) => response.status).sort(),
    [200, 400],
  )

  const me = await call('/auth/me', { cookie })
  assert.equal(field(me.body, 'user', 'emailVerified'), true)

  const replay = await call('/auth/verify-email', { method: 'POST', body: { token } })
  assert.equal(replay.status, 400)
  assert.equal(field(replay.body, 'error', 'code'), 'INVALID_TOKEN')

  const created = await call('/startups', { method: 'POST', cookie, body: startupBody })
  assert.equal(created.status, 201)
  const createdId = field<string>(created.body, 'startup', 'id')
  const removed = await call(`/startups/${createdId}`, { method: 'DELETE', cookie })
  assert.equal(removed.status, 200)
})

test('a draft startup is invisible publicly but editable by its owner', async () => {
  const created = await call('/startups', {
    method: 'POST',
    cookie: founderCookie,
    body: {
      name: 'Aurora Test Labs',
      tagline: 'A test startup with a clear and useful tagline.',
      description:
        'Aurora Test Labs builds deterministic test infrastructure for teams shipping AI products.',
      category: 'AI & ML',
      stage: 'Seed',
      location: 'San Francisco, US',
      website: 'https://aurora.test',
      fundingGoal: 100_000,
      currency: 'USD',
      status: 'draft',
    },
  })
  assert.equal(created.status, 201)
  assert.equal(field(created.body, 'startup', 'status'), 'draft')
  startupId = field(created.body, 'startup', 'id')
  startupSlug = field(created.body, 'startup', 'slug')

  const hidden = await call(`/startups/${startupSlug}`)
  assert.equal(hidden.status, 404)
  assert.equal(field(hidden.body, 'error', 'code'), 'STARTUP_NOT_FOUND')

  const ownerView = await call(`/startups/${startupSlug}`, { cookie: founderCookie })
  assert.equal(ownerView.status, 200)
  assert.equal(field(ownerView.body, 'isOwner'), true)

  const published = await call(`/startups/${startupId}`, {
    method: 'PATCH',
    cookie: founderCookie,
    body: { status: 'published' },
  })
  assert.equal(published.status, 200)
  assert.equal(field(published.body, 'startup', 'status'), 'published')

  // A partial PATCH must not apply create-time defaults and wipe the profile.
  const afterPatch = await call(`/startups/${startupSlug}`, { cookie: founderCookie })
  assert.equal(field(afterPatch.body, 'startup', 'fundingGoal'), 100_000)
  assert.equal(field(afterPatch.body, 'startup', 'currency'), 'USD')
  assert.equal(field(afterPatch.body, 'startup', 'website'), 'https://aurora.test')
  assert.equal(field(afterPatch.body, 'startup', 'location'), 'San Francisco, US')
})

test('funding is atomic, idempotent, and blocks self-investment', async () => {
  const registered = await call('/auth/register', {
    method: 'POST',
    body: { name: 'Noor Test', email: 'noor@test.dev', password: 'Password123!' },
  })
  assert.equal(registered.status, 201)
  investorCookie = registered.cookie
  markEmailVerified('noor@test.dev')

  const first = await call(`/startups/${startupId}/fund`, {
    method: 'POST',
    cookie: investorCookie,
    headers: { 'idempotency-key': 'test-fund-key-0001' },
    body: { amount: 1000, message: 'Great team.' },
  })
  assert.equal(first.status, 201)
  assert.equal(field(first.body, 'funded'), 1000)
  assert.equal(field(first.body, 'progress'), 1)
  pledgeId = field(first.body, 'pledge', 'id')

  const replay = await call(`/startups/${startupId}/fund`, {
    method: 'POST',
    cookie: investorCookie,
    headers: { 'idempotency-key': 'test-fund-key-0001' },
    body: { amount: 1000, message: 'Great team.' },
  })
  assert.equal(replay.status, 201)
  assert.equal(replay.headers.get('idempotent-replayed'), 'true')
  assert.equal(field(replay.body, 'pledge', 'id'), pledgeId)
  assert.equal(field(replay.body, 'funded'), 1000)

  const reused = await call(`/startups/${startupId}/fund`, {
    method: 'POST',
    cookie: investorCookie,
    headers: { 'idempotency-key': 'test-fund-key-0001' },
    body: { amount: 2000, message: 'Different body.' },
  })
  assert.equal(reused.status, 409)
  assert.equal(field(reused.body, 'error', 'code'), 'IDEMPOTENCY_KEY_REUSED')

  const selfFunding = await call(`/startups/${startupId}/fund`, {
    method: 'POST',
    cookie: founderCookie,
    headers: { 'idempotency-key': 'test-self-fund-key-01' },
    body: { amount: 500, message: '' },
  })
  assert.equal(selfFunding.status, 400)
  assert.equal(field(selfFunding.body, 'error', 'code'), 'OWN_STARTUP')

  // A rejected write must roll back its idempotency row. Otherwise the same
  // retry would be stuck on REQUEST_IN_PROGRESS instead of reporting the error.
  const selfFundingRetry = await call(`/startups/${startupId}/fund`, {
    method: 'POST',
    cookie: founderCookie,
    headers: { 'idempotency-key': 'test-self-fund-key-01' },
    body: { amount: 500, message: '' },
  })
  assert.equal(selfFundingRetry.status, 400)
  assert.equal(field(selfFundingRetry.body, 'error', 'code'), 'OWN_STARTUP')

  const tooSmall = await call(`/startups/${startupId}/fund`, {
    method: 'POST',
    cookie: investorCookie,
    body: { amount: 1, message: '' },
  })
  assert.equal(tooSmall.status, 400)
  assert.equal(field(tooSmall.body, 'error', 'code'), 'VALIDATION_ERROR')
})

test('help requests are stored once and surface on the founder dashboard', async () => {
  const first = await call(`/startups/${startupId}/help`, {
    method: 'POST',
    cookie: investorCookie,
    headers: { 'idempotency-key': 'test-help-key-0001' },
    body: {
      kind: 'mentorship',
      message: 'Happy to help with enterprise pricing and introductions.',
      contactEmail: 'noor@test.dev',
    },
  })
  assert.equal(first.status, 201)
  helpId = field(first.body, 'request', 'id')

  const replay = await call(`/startups/${startupId}/help`, {
    method: 'POST',
    cookie: investorCookie,
    headers: { 'idempotency-key': 'test-help-key-0001' },
    body: {
      kind: 'mentorship',
      message: 'Happy to help with enterprise pricing and introductions.',
      contactEmail: 'noor@test.dev',
    },
  })
  assert.equal(replay.status, 201)
  assert.equal(field(replay.body, 'request', 'id'), helpId)

  const dashboard = await call('/dashboard', { cookie: founderCookie })
  assert.equal(dashboard.status, 200)
  assert.equal(field(dashboard.body, 'stats', 'totalRaised'), 1000)
  assert.equal(field(dashboard.body, 'stats', 'totalBackers'), 1)
  assert.equal(field(dashboard.body, 'stats', 'activeStartups'), 1)
  assert.equal(field(dashboard.body, 'stats', 'openHelp'), 1)
  assert.equal(field(dashboard.body, 'startups', '0', 'investorCount'), 1)
  assert.equal(field(dashboard.body, 'startups', '0', 'helpCount'), 1)
  assert.equal(field(dashboard.body, 'helpRequests', '0', 'id'), helpId)

  const investorDashboard = await call('/dashboard', { cookie: investorCookie })
  assert.equal(field(investorDashboard.body, 'investments', '0', 'amount'), 1000)
})

test('mandatory verification mode: anonymous and non-owner access remain denied', async () => {
  const meFlag = await call('/auth/me', { cookie: founderCookie })
  assert.equal(field(meFlag.body, 'emailVerificationRequired'), true)

  const anonCreate = await call('/startups', { method: 'POST', body: {} })
  assert.equal(anonCreate.status, 401)
  assert.equal(field(anonCreate.body, 'error', 'code'), 'UNAUTHORIZED')

  const anonFund = await call(`/startups/${startupId}/fund`, {
    method: 'POST',
    body: { amount: 100, message: '' },
  })
  assert.equal(anonFund.status, 401)
  assert.equal(field(anonFund.body, 'error', 'code'), 'UNAUTHORIZED')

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
  assert.equal(field(nonOwnerDelete.body, 'error', 'code'), 'FORBIDDEN')
})

test('explore search, filters, and wildcard escaping work', async () => {
  const search = await call('/startups?q=Aurora&category=AI%20%26%20ML&sort=trending')
  assert.equal(search.status, 200)
  assert.equal(field(search.body, 'total'), 1)
  assert.equal(field(search.body, 'items', '0', 'id'), startupId)

  const wildcard = await call('/startups?q=%25')
  assert.equal(wildcard.status, 200)
  assert.equal(field(wildcard.body, 'total'), 0)

  const pageLimit = await call('/startups?limit=999')
  assert.equal(pageLimit.status, 400)
  assert.equal(field(pageLimit.body, 'error', 'code'), 'VALIDATION_ERROR')
})

test('uploads reject spoofed content and accept real images', async () => {
  const spoofed = new FormData()
  spoofed.append(
    'file',
    new Blob(['<script>alert(1)</script>'], { type: 'image/png' }),
    'fake.png',
  )
  const rejected = await fetch(`${base}/api/uploads`, {
    method: 'POST',
    headers: { cookie: founderCookie },
    body: spoofed,
  })
  assert.equal(rejected.status, 400)
  const rejectedBody = (await rejected.json()) as Record<string, unknown>
  assert.equal(field(rejectedBody, 'error', 'code'), 'INVALID_FILE_CONTENT')

  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=',
    'base64',
  )
  const form = new FormData()
  form.append('file', new Blob([png], { type: 'image/png' }), 'pixel.png')
  const accepted = await fetch(`${base}/api/uploads`, {
    method: 'POST',
    headers: { cookie: founderCookie },
    body: form,
  })
  assert.equal(accepted.status, 201)
  const acceptedBody = (await accepted.json()) as Record<string, unknown>
  const url = field<string>(acceptedBody, 'file', 'url')
  assert.match(url, /^\/uploads\/[a-f0-9-]+\.png$/)
  const filename = url.replace('/uploads/', '')

  // Deletion is owner-only: another signed-in user gets 403, owner succeeds.
  const forbidden = await fetch(`${base}/api/uploads/${filename}`, {
    method: 'DELETE',
    headers: { cookie: investorCookie },
  })
  assert.equal(forbidden.status, 403)

  const deleted = await fetch(`${base}/api/uploads/${filename}`, {
    method: 'DELETE',
    headers: { cookie: founderCookie },
  })
  assert.equal(deleted.status, 200)

  const gone = await fetch(`${base}/api/uploads/${filename}`, {
    method: 'DELETE',
    headers: { cookie: founderCookie },
  })
  assert.equal(gone.status, 404)

  const pdfBytes = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF')
  const pdfForm = new FormData()
  pdfForm.append('file', new Blob([pdfBytes], { type: 'application/pdf' }), 'pitch.pdf')
  const pdfUpload = await fetch(`${base}/api/uploads`, {
    method: 'POST',
    headers: { cookie: founderCookie },
    body: pdfForm,
  })
  assert.equal(pdfUpload.status, 201)
  const pdfResult = (await pdfUpload.json()) as Record<string, unknown>
  const pdfUrl = field<string>(pdfResult, 'file', 'url')
  assert.match(pdfUrl, /^\/uploads\/[a-f0-9-]+\.pdf$/)

  const anonymousPdf = await fetch(`${base}${pdfUrl}`)
  assert.equal(anonymousPdf.status, 401)
  const authenticatedPdf = await fetch(`${base}${pdfUrl}`, { headers: { cookie: founderCookie } })
  assert.equal(authenticatedPdf.status, 200)
  assert.equal(await authenticatedPdf.text(), pdfBytes.toString())

  const pdfFilename = pdfUrl.replace('/uploads/', '')
  const pdfDeleted = await fetch(`${base}/api/uploads/${pdfFilename}`, {
    method: 'DELETE',
    headers: { cookie: founderCookie },
  })
  assert.equal(pdfDeleted.status, 200)
  rmSync(join(config.uploadsDir, filename), { force: true })
  rmSync(join(config.uploadsDir, pdfFilename), { force: true })
})

test('mutations from an unknown browser origin are rejected', async () => {
  const result = await call('/auth/login', {
    method: 'POST',
    headers: { origin: 'https://evil.example' },
    body: { email: 'maya@test.dev', password: 'Password123!' },
  })
  assert.equal(result.status, 403)
  assert.equal(field(result.body, 'error', 'code'), 'ORIGIN_NOT_ALLOWED')
})

test('CORS preflight allows declared origins and rejects others', async () => {
  const allowed = await fetch(`${base}/api/startups`, {
    method: 'OPTIONS',
    headers: {
      origin: 'http://localhost:5173',
      'access-control-request-method': 'POST',
      'access-control-request-headers': 'content-type, idempotency-key',
    },
  })
  assert.equal(allowed.status, 204)
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173')
  assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true')

  const rejected = await fetch(`${base}/api/startups`, {
    method: 'OPTIONS',
    headers: {
      origin: 'https://evil.example',
      'access-control-request-method': 'POST',
    },
  })
  assert.equal(rejected.status, 403)
})

test('login rotates sessions, logout revokes them, and audit trail is written', async () => {
  const badLogin = await call('/auth/login', {
    method: 'POST',
    body: { email: 'maya@test.dev', password: 'wrong-password' },
  })
  assert.equal(badLogin.status, 401)
  assert.equal(field(badLogin.body, 'error', 'code'), 'INVALID_CREDENTIALS')

  const login = await call('/auth/login', {
    method: 'POST',
    body: { email: 'maya@test.dev', password: 'Password123!' },
  })
  assert.equal(login.status, 200)
  assert.match(login.cookie, /^ellipse_session=/)

  const logout = await call('/auth/logout', { method: 'POST', cookie: login.cookie })
  assert.equal(logout.status, 200)

  const me = await call('/auth/me', { cookie: login.cookie })
  assert.equal(me.status, 200)
  assert.equal(field(me.body, 'user'), null)

  const audits = db
    .prepare('SELECT COUNT(*) AS total FROM audit_events')
    .get() as { total: number }
  assert.ok(Number(audits.total) >= 8)
})

test('password reset is single-use, revokes sessions, and verifies the address', async () => {
  const login = await call('/auth/login', {
    method: 'POST',
    body: { email: 'unverified@test.dev', password: 'Password123!' },
  })
  assert.equal(login.status, 200)
  const oldCookie = login.cookie

  const forgot = await call('/auth/forgot-password', {
    method: 'POST',
    body: { email: 'unverified@test.dev' },
  })
  assert.equal(forgot.status, 200)

  const token = latestEmailToken('unverified@test.dev', '/reset-password')
  const resetAttempts = await Promise.all(
    ['BrandNewPass123!', 'OtherNewPass456!'].map((password) =>
      call('/auth/reset-password', { method: 'POST', body: { token, password } }),
    ),
  )
  assert.deepEqual(
    resetAttempts.map((response) => response.status).sort(),
    [200, 400],
  )

  const revoked = await call('/auth/me', { cookie: oldCookie })
  assert.equal(field(revoked.body, 'user'), null)

  const oldPassword = await call('/auth/login', {
    method: 'POST',
    body: { email: 'unverified@test.dev', password: 'Password123!' },
  })
  assert.equal(oldPassword.status, 401)

  const winningPassword = resetAttempts.find((response) => response.status === 200)
  assert.ok(winningPassword)
  const passwordFromWinningAttempt = resetAttempts.indexOf(winningPassword) === 0
    ? 'BrandNewPass123!'
    : 'OtherNewPass456!'
  const newPassword = await call('/auth/login', {
    method: 'POST',
    body: { email: 'unverified@test.dev', password: passwordFromWinningAttempt },
  })
  assert.equal(newPassword.status, 200)
  assert.equal(field(newPassword.body, 'user', 'emailVerified'), true)

  const replay = await call('/auth/reset-password', {
    method: 'POST',
    body: { token, password: 'AnotherPass123!' },
  })
  assert.equal(replay.status, 400)
  assert.equal(field(replay.body, 'error', 'code'), 'INVALID_TOKEN')

  const unknown = await call('/auth/forgot-password', {
    method: 'POST',
    body: { email: 'nobody@test.dev' },
  })
  assert.equal(unknown.status, 200)
  assert.deepEqual(unknown.body, { ok: true })
})

test('unknown API routes return the shared error envelope', async () => {
  const result = await call('/does-not-exist')
  assert.equal(result.status, 404)
  assert.equal(field(result.body, 'error', 'code'), 'NOT_FOUND')
  assert.ok(field<string>(result.body, 'error', 'requestId').startsWith('req_'))
})
