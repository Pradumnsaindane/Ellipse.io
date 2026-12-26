import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { rmSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

/**
 * Demo mode is the login-free path: a visitor with no cookie is attached to the
 * seeded founder, so the dashboard and every authenticated write work directly.
 */
process.env.NODE_ENV = 'test'
process.env.DATABASE_PATH = join(tmpdir(), `ellipse-demo-${randomUUID()}.db`)
process.env.DEMO_MODE = 'true'
process.env.SEED_DEMO_DATA = 'false'
process.env.APP_ORIGIN = 'http://localhost:5173'
process.env.LOG_LEVEL = 'error'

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

async function call(path: string): Promise<{ status: number; body: unknown }> {
  const response = await fetch(`${base}/api${path}`)
  return { status: response.status, body: await response.json() }
}

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()))
  db.close()
  for (const suffix of ['', '-wal', '-shm']) {
    rmSync(`${databasePath}${suffix}`, { force: true })
  }
})

test('demo mode signs anonymous visitors in as the seeded founder', async () => {
  const me = await call('/auth/me')
  assert.equal(me.status, 200)
  const meBody = me.body as { user: { email: string } | null; demoMode: boolean }
  assert.equal(meBody.demoMode, true)
  assert.equal(meBody.user?.email, 'maya@ellipse.dev')
})

test('demo mode opens the populated dashboard without a session cookie', async () => {
  const dashboard = await call('/dashboard')
  assert.equal(dashboard.status, 200)
  const body = dashboard.body as { startups: unknown[]; stats: { activeStartups: number } }
  assert.ok(body.startups.length > 0)
  assert.ok(body.stats.activeStartups > 0)
})
