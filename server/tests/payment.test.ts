import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import Stripe from 'stripe'

/**
 * Webhook verification and settlement are tested against a throwaway SQLite
 * database with fake Stripe credentials. Signatures are generated with the
 * real Stripe SDK, so verification runs the same code path as production;
 * no network call is ever made.
 */
process.env.NODE_ENV = 'test'
process.env.DATABASE_PATH = join(tmpdir(), `ellipse-payments-${randomUUID()}.db`)
process.env.SEED_DEMO_DATA = 'false'
process.env.DEMO_MODE = 'false'
process.env.APP_ORIGIN = 'http://localhost:5173'
process.env.LOG_LEVEL = 'error'
process.env.RESEND_API_KEY = ''
process.env.SUPABASE_URL = ''
process.env.SUPABASE_SECRET_KEY = ''
process.env.PAYMENTS_PROVIDER = 'stripe'
process.env.STRIPE_SECRET_KEY = 'sk_test_fake0000000000000000'
const WEBHOOK_SECRET = 'whsec_testsecret0000000000000'
process.env.STRIPE_WEBHOOK_SECRET = WEBHOOK_SECRET

const { db, getOne, initDb, nowIso, run } = await import('../db.ts')
const { createPendingFunding, processStripeEvent, verifyStripeWebhook } =
  await import('../services/payment-service.ts')

await initDb()
const databasePath = process.env.DATABASE_PATH

const ownerId = 'usr_owner_test'
const investorId = 'usr_investor_test'
await run(
  "INSERT INTO users (id, name, email, password_hash, role, created_at, email_verified_at) VALUES (?, 'Owner', 'owner@pay.test', 'x', 'founder', ?, ?), (?, 'Investor', 'investor@pay.test', 'x', 'founder', ?, ?)",
  [ownerId, nowIso(), nowIso(), investorId, nowIso(), nowIso()],
)
await run(
  `INSERT INTO startups (id, owner_id, name, slug, tagline, description, category, stage, currency, status, created_at, updated_at)
   VALUES ('stp_pay_test', ?, 'Pay Test Co', 'pay-test-co', 'tag', 'desc', 'SaaS', 'Seed', 'USD', 'published', ?, ?)`,
  [ownerId, nowIso(), nowIso()],
)

after(() => {
  db.close()
  for (const suffix of ['', '-wal', '-shm']) {
    rmSync(`${databasePath}${suffix}`, { force: true })
  }
})

function checkoutEvent(id: string, fundingId: string, paymentStatus = 'paid', amountTotal = 1000) {
  return JSON.stringify({
    id,
    object: 'event',
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_test_1',
        object: 'checkout.session',
        payment_status: paymentStatus,
        amount_total: amountTotal,
        metadata: { funding_id: fundingId },
      },
    },
  })
}

function sign(payload: string): string {
  return new Stripe('sk_test_fake0000000000000000').webhooks.generateTestHeaderString({
    payload,
    secret: WEBHOOK_SECRET,
  })
}

async function fundedCents(): Promise<number> {
  return Number(
    (await getOne<{ funded_cents: number }>('SELECT funded_cents FROM startups WHERE id = ?', [
      'stp_pay_test',
    ]))?.funded_cents ?? -1,
  )
}

test('pending funding does not credit the startup', async () => {
  const pending = await createPendingFunding('stp_pay_test', investorId, 10, 'hello')
  assert.equal(pending.amountCents, 1000)
  assert.equal(await fundedCents(), 0)
})

test('a valid signed webhook settles exactly once', async () => {
  const pending = await createPendingFunding('stp_pay_test', investorId, 10, null)
  const payload = checkoutEvent('evt_settle_1', pending.id)
  const event = verifyStripeWebhook(Buffer.from(payload), sign(payload))
  assert.equal(event.type, 'checkout.session.completed')

  const first = await processStripeEvent(event)
  assert.equal(first.settled, true)
  assert.equal(await fundedCents(), 1000)

  // Stripe retries the same event; replay must not double-credit.
  const replay = verifyStripeWebhook(Buffer.from(payload), sign(payload))
  const second = await processStripeEvent(replay)
  assert.equal(second.duplicate, true)
  assert.equal(await fundedCents(), 1000)

  const funding = await getOne<{ status: string }>('SELECT status FROM funding WHERE id = ?', [
    pending.id,
  ])
  assert.equal(funding?.status, 'settled')
})

test('forged signatures and unpaid sessions never settle', async () => {
  const pending = await createPendingFunding('stp_pay_test', investorId, 10, null)
  const payload = checkoutEvent('evt_forged_1', pending.id)
  assert.throws(
    () => verifyStripeWebhook(Buffer.from(payload), 't=1,v1=deadbeef'),
    (error: unknown) => (error as { code?: string }).code === 'INVALID_SIGNATURE',
  )
  assert.equal(await fundedCents(), 1000)

  const unpaidPayload = checkoutEvent('evt_unpaid_1', pending.id, 'unpaid')
  const unpaid = verifyStripeWebhook(Buffer.from(unpaidPayload), sign(unpaidPayload))
  const result = await processStripeEvent(unpaid)
  assert.equal(result.settled, false)
  assert.equal(await fundedCents(), 1000)
})

test('self-funding is rejected before a checkout exists', async () => {
  await assert.rejects(
    () => createPendingFunding('stp_pay_test', ownerId, 10, null),
    (error: unknown) => (error as { code?: string }).code === 'OWN_STARTUP',
  )
})
