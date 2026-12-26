import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { rmSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

/**
 * Every seeded person must be able to sign in with their own email. This is the
 * real-account path that demo mode bypasses.
 */
process.env.NODE_ENV = 'test'
process.env.DATABASE_PATH = join(tmpdir(), `ellipse-login-${randomUUID()}.db`)
process.env.DEMO_MODE = 'false'
process.env.SEED_DEMO_DATA = 'false'
process.env.APP_ORIGIN = 'http://localhost:5173'
process.env.LOG_LEVEL = 'error'
process.env.TURNSTILE_SECRET_KEY = ''

const { createApp } = await import('../app.ts')
const { db } = await import('../db.ts')
const { seedIfEmpty } = await import('../seed.ts')

const app = await createApp()
await seedIfEmpty()

const server = app.listen(0, '127.0.0.1')
await new Promise<void>((resolve, reject) => {
  server.once('listening', resolve)
  server.once('error', reject)
})

const address = server.address() as AddressInfo
const base = `http://127.0.0.1:${address.port}`
const databasePath = process.env.DATABASE_PATH

const people = ['maya', 'arjun', 'lena', 'sam', 'noor']

async function login(email: string, password: string) {
  const response = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return {
    status: response.status,
    body: (await response.json()) as {
      user?: { email: string }
      error?: { code: string }
    },
    cookie: response.headers.getSetCookie()[0]?.split(';')[0] ?? '',
  }
}

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()))
  db.close()
  for (const suffix of ['', '-wal', '-shm']) {
    rmSync(`${databasePath}${suffix}`, { force: true })
  }
})

test('every seeded user can sign in with their own email', async () => {
  for (const person of people) {
    const email = `${person}@ellipse.dev`
    const result = await login(email, 'Password123!')
    assert.equal(result.status, 200, `${email} should sign in`)
    assert.equal(result.body.user?.email, email)
    assert.ok(result.cookie.startsWith('ellipse_session='), `${email} should receive a session`)
  }
})

test('a signed-in session resolves to the same user', async () => {
  const result = await login('arjun@ellipse.dev', 'Password123!')
  assert.equal(result.status, 200)

  const me = await fetch(`${base}/api/auth/me`, {
    headers: { cookie: result.cookie },
  })
  assert.equal(me.status, 200)
  const body = (await me.json()) as { user: { email: string } | null; demoMode: boolean }
  assert.equal(body.demoMode, false)
  assert.equal(body.user?.email, 'arjun@ellipse.dev')
})

test('a wrong password is rejected without a session', async () => {
  const result = await login('arjun@ellipse.dev', 'not-the-password')
  assert.equal(result.status, 401)
  assert.equal(result.body.error?.code, 'INVALID_CREDENTIALS')
  assert.equal(result.cookie, '')
})
