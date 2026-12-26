import { randomUUID } from 'node:crypto'
import Stripe from 'stripe'
import { config } from '../config.ts'
import { getOne, nowIso, run, transaction } from '../db.ts'
import { HttpError } from '../lib.ts'
import { log } from '../logger.ts'
import { notifyFunding } from './startup-service.ts'

/**
 * Stripe Checkout for funding. Manual pledges remain the fallback whenever
 * PAYMENTS_PROVIDER is not `stripe` or either secret is missing (see
 * config.stripeEnabled). Money is only credited to a startup when the
 * signed webhook settles a `pending` funding row — never from a browser
 * redirect or a client-supplied "success" message.
 */

let stripeClient: Stripe | null = null

export function isStripeEnabled(): boolean {
  return config.payments.stripeEnabled
}

function stripe(): Stripe {
  const secret = config.payments.stripeSecretKey
  if (!secret) {
    throw new HttpError(503, 'PAYMENTS_UNAVAILABLE', 'Card payments are not configured.')
  }
  stripeClient ??= new Stripe(secret, { appInfo: { name: 'ellipse-api', version: config.version } })
  return stripeClient
}

interface PendingFunding {
  id: string
  startupId: string
  investorId: string
  amountCents: number
  amount: number
  createdAt: string
  slug: string
  name: string
  currency: string
}

/**
 * Creates a `pending` funding row for a Stripe checkout. The row has no
 * effect on `funded_cents` until the webhook settles it.
 */
export async function createPendingFunding(
  startupId: string,
  investorId: string,
  amount: number,
  message: string | null,
): Promise<PendingFunding> {
  const startup = await getOne<{
    id: string
    slug: string
    name: string
    currency: string
    owner_id: string
    status: string
  }>('SELECT id, slug, name, currency, owner_id, status FROM startups WHERE id = ?', [startupId])
  if (!startup || startup.status !== 'published') {
    throw new HttpError(404, 'STARTUP_NOT_FOUND', 'Startup not found.')
  }
  if (startup.owner_id === investorId) {
    throw new HttpError(400, 'OWN_STARTUP', 'You cannot invest in your own startup.')
  }

  const id = `fnd_${randomUUID()}`
  const now = nowIso()
  const amountCents = Math.round(amount * 100)
  await run(
    `INSERT INTO funding (id, startup_id, investor_id, amount_cents, message, status, provider, provider_ref, created_at)
     VALUES (?, ?, ?, ?, ?, 'pending', 'stripe', NULL, ?)`,
    [id, startup.id, investorId, amountCents, message, now],
  )
  return {
    id,
    startupId: startup.id,
    investorId,
    amountCents,
    amount: amountCents / 100,
    createdAt: now,
    slug: startup.slug,
    name: startup.name,
    currency: startup.currency,
  }
}

/**
 * Creates (or replays, via Stripe idempotency) a Checkout Session for a
 * pending funding row and records the session id as `provider_ref`.
 */
export async function createStripeCheckout(
  pending: PendingFunding,
  startupName: string,
  currency: string,
): Promise<{ checkoutUrl: string; sessionId: string }> {
  const metadata = {
    funding_id: pending.id,
    startup_id: pending.startupId,
    investor_id: pending.investorId,
  }
  let session: Stripe.Checkout.Session
  try {
    session = await stripe().checkout.sessions.create(
      {
        mode: 'payment',
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: currency.toLowerCase(),
              unit_amount: pending.amountCents,
              product_data: { name: `Funding for ${startupName}` },
            },
          },
        ],
        success_url: `${config.appUrl}/startups/${pending.slug}?payment=success`,
        cancel_url: `${config.appUrl}/startups/${pending.slug}?payment=cancelled`,
        metadata,
        payment_intent_data: { metadata },
      },
      { idempotencyKey: `funding:${pending.id}` },
    )
  } catch (error) {
    await run("UPDATE funding SET status = 'failed' WHERE id = ? AND status = 'pending'", [pending.id])
    log('error', 'stripe_checkout_failed', {
      fundingId: pending.id,
      error: error instanceof Error ? error.message : String(error),
    })
    throw new HttpError(
      502,
      'PAYMENT_PROVIDER_UNAVAILABLE',
      'Card payments are temporarily unavailable. Please try again.',
    )
  }

  if (!session.url) {
    await run("UPDATE funding SET status = 'failed' WHERE id = ? AND status = 'pending'", [pending.id])
    throw new HttpError(502, 'PAYMENT_PROVIDER_UNAVAILABLE', 'Card payments are temporarily unavailable.')
  }
  await run('UPDATE funding SET provider_ref = ? WHERE id = ?', [session.id, pending.id])
  return { checkoutUrl: session.url, sessionId: session.id }
}

/** Verifies the Stripe signature over the raw request body. */
export function verifyStripeWebhook(rawBody: Buffer, signature: string): Stripe.Event {
  const secret = config.payments.stripeWebhookSecret
  if (!secret) {
    throw new HttpError(503, 'PAYMENTS_UNAVAILABLE', 'Webhooks are not configured.')
  }
  try {
    return stripe().webhooks.constructEvent(rawBody, signature, secret)
  } catch {
    throw new HttpError(400, 'INVALID_SIGNATURE', 'Webhook signature verification failed.')
  }
}

export interface ProcessEventResult {
  duplicate: boolean
  settled: boolean
  ignored: boolean
}

/**
 * Applies one Stripe event exactly once. The event id is recorded in
 * `payment_events` inside the same transaction that settles the funding
 * row, so a Stripe retry can never credit a startup twice.
 */
export async function processStripeEvent(event: Stripe.Event): Promise<ProcessEventResult> {
  if (await getOne<{ id: string }>('SELECT id FROM payment_events WHERE id = ?', [event.id])) {
    return { duplicate: true, settled: false, ignored: false }
  }

  let settled = false
  let ignored = false
  let settledFunding:
    | { startupId: string; investorId: string; amountCents: number; message: string | null }
    | undefined

  let duplicate = false
  await transaction(async () => {
    const inserted = await run('INSERT INTO payment_events (id, type, funding_id, processed_at) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO NOTHING', [
      event.id,
      event.type,
      fundingIdFromEvent(event),
      nowIso(),
    ])
    if (inserted.changes === 0) {
      duplicate = true
      return
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session
      const fundingId = session.metadata?.funding_id
      if (!fundingId || session.payment_status !== 'paid') {
        ignored = true
        return
      }
      const funding = await getOne<{
        id: string
        startup_id: string
        investor_id: string
        amount_cents: number
        message: string | null
        status: string
      }>('SELECT * FROM funding WHERE id = ?', [fundingId])
      if (!funding || funding.status !== 'pending') {
        ignored = true
        return
      }
      if (session.amount_total !== null && session.amount_total !== funding.amount_cents) {
        log('error', 'stripe_amount_mismatch', {
          fundingId,
          expected: funding.amount_cents,
          received: session.amount_total,
        })
        ignored = true
        return
      }
      const updated = await run("UPDATE funding SET status = 'settled' WHERE id = ? AND status = 'pending'", [
        funding.id,
      ])
      if (Number(updated.changes) === 1) {
        await run('UPDATE startups SET funded_cents = funded_cents + ?, updated_at = ? WHERE id = ?', [
          funding.amount_cents,
          nowIso(),
          funding.startup_id,
        ])
        settled = true
        settledFunding = {
          startupId: funding.startup_id,
          investorId: funding.investor_id,
          amountCents: funding.amount_cents,
          message: funding.message,
        }
      } else {
        ignored = true
      }
      return
    }

    if (event.type === 'checkout.session.expired') {
      const session = event.data.object as Stripe.Checkout.Session
      const fundingId = session.metadata?.funding_id
      if (fundingId) {
        await run("UPDATE funding SET status = 'expired' WHERE id = ? AND status = 'pending'", [fundingId])
      }
      ignored = true
      return
    }

    ignored = true
  })

  if (duplicate) return { duplicate: true, settled: false, ignored: false }

  if (settled && settledFunding) {
    await notifyFunding(
      settledFunding.startupId,
      settledFunding.investorId,
      settledFunding.amountCents,
      settledFunding.message,
    )
  }
  return { duplicate: false, settled, ignored }
}

function fundingIdFromEvent(event: Stripe.Event): string | null {
  if (
    event.type === 'checkout.session.completed' ||
    event.type === 'checkout.session.expired'
  ) {
    const session = event.data.object as Stripe.Checkout.Session
    return session.metadata?.funding_id ?? null
  }
  return null
}
