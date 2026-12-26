import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { authUser, requireAuth, requireVerifiedEmail } from '../auth.ts'
import { parseBody } from '../lib.ts'
import { auditContext, recordAudit } from '../services/audit-service.ts'
import { parseIdempotencyKey, withIdempotency } from '../services/idempotency-service.ts'
import {
  createStartup,
  deleteStartup,
  featuredStartups,
  fundSchema,
  getStartupBySlug,
  helpSchema,
  listStartups,
  listStartupsQuerySchema,
  recordFunding,
  requestHelp,
  startupSchema,
  updateStartup,
  updateStartupSchema,
} from '../services/startup-service.ts'
import {
  createPendingFunding,
  createStripeCheckout,
  isStripeEnabled,
} from '../services/payment-service.ts'
import { verifyTurnstile } from '../services/turnstile-service.ts'

export const startupsRouter = Router()

/** Money-like writes are capped per account so one user cannot spam founders. */
const writeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? 'anonymous',
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many funding or help submissions. Try again in an hour.',
    },
  },
})

function param(value: string | string[]): string {
  return Array.isArray(value) ? (value[0] ?? '') : value
}

startupsRouter.get('/', async (req, res) => {
  const query = parseBody(listStartupsQuerySchema, req.query)
  res.json(await listStartups(query))
})

startupsRouter.get('/featured', async (_req, res) => {
  res.json({ items: await featuredStartups() })
})

startupsRouter.get('/:slug', async (req, res) => {
  res.json(await getStartupBySlug(param(req.params.slug), req.user?.id))
})

startupsRouter.post('/', requireAuth, requireVerifiedEmail, async (req, res) => {
  const user = authUser(req)
  const data = parseBody(startupSchema, req.body)
  const startup = await createStartup(user.id, data)

  await recordAudit({
    actorId: user.id,
    action: 'startup.created',
    entityType: 'startup',
    entityId: startup.id,
    metadata: { name: startup.name, status: startup.status },
    context: auditContext(req),
  })

  res.status(201).json({ startup })
})

startupsRouter.patch('/:id', requireAuth, async (req, res) => {
  const user = authUser(req)
  const startupId = param(req.params.id)
  const data = parseBody(updateStartupSchema, req.body)
  const startup = await updateStartup(startupId, user.id, data)

  await recordAudit({
    actorId: user.id,
    action: 'startup.updated',
    entityType: 'startup',
    entityId: startupId,
    metadata: { fields: Object.keys(data), status: startup.status },
    context: auditContext(req),
  })

  res.json({ startup })
})

startupsRouter.delete('/:id', requireAuth, async (req, res) => {
  const user = authUser(req)
  const startupId = param(req.params.id)
  await deleteStartup(startupId, user.id)

  await recordAudit({
    actorId: user.id,
    action: 'startup.deleted',
    entityType: 'startup',
    entityId: startupId,
    context: auditContext(req),
  })

  res.json({ ok: true })
})

startupsRouter.post(
  '/:id/fund',
  requireAuth,
  requireVerifiedEmail,
  writeLimiter,
  async (req, res) => {
    const user = authUser(req)
    const startupId = param(req.params.id)
    const data = parseBody(fundSchema, req.body)
    await verifyTurnstile(data.turnstileToken, req.ip)

    // The one-time CAPTCHA token must not be part of the idempotency hash.
    const payload = { amount: data.amount, message: data.message }

    if (isStripeEnabled()) {
      // Stripe path: record a pending pledge, open a Checkout session, and
      // credit the startup only when the signed webhook settles the row.
      // Stripe-side idempotency is keyed by the funding id, so a retry
      // cannot create a second payable session for the same pledge.
      const pending = await createPendingFunding(
        startupId,
        user.id,
        payload.amount,
        payload.message || null,
      )
      const checkout = await createStripeCheckout(pending, pending.name, pending.currency)
      await recordAudit({
        actorId: user.id,
        action: 'funding.checkout_created',
        entityType: 'startup',
        entityId: startupId,
        metadata: { amount: payload.amount, pledgeId: pending.id },
        context: auditContext(req),
      })
      res.status(201).json({
        checkoutUrl: checkout.checkoutUrl,
        provider: 'stripe',
        pledge: { id: pending.id, amount: pending.amount, createdAt: pending.createdAt },
      })
      return
    }

    const result = await withIdempotency({
      userId: user.id,
      scope: `startup:${startupId}:fund`,
      key: parseIdempotencyKey(req.get('idempotency-key')),
      payload,
      execute: async () => ({
        status: 201,
        body: await recordFunding(startupId, user.id, payload),
      }),
    })

    if (result.replayed) {
      res.setHeader('Idempotent-Replayed', 'true')
    } else {
      await recordAudit({
        actorId: user.id,
        action: 'funding.committed',
        entityType: 'startup',
        entityId: startupId,
        metadata: { amount: payload.amount, pledgeId: result.body.pledge.id },
        context: auditContext(req),
      })
    }

    res.status(result.status).json(result.body)
  },
)

startupsRouter.post(
  '/:id/help',
  requireAuth,
  requireVerifiedEmail,
  writeLimiter,
  async (req, res) => {
    const user = authUser(req)
    const startupId = param(req.params.id)
    const data = parseBody(helpSchema, req.body)
    await verifyTurnstile(data.turnstileToken, req.ip)

    const payload = {
      kind: data.kind,
      message: data.message,
      contactEmail: data.contactEmail,
    }

    const result = await withIdempotency({
      userId: user.id,
      scope: `startup:${startupId}:help`,
      key: parseIdempotencyKey(req.get('idempotency-key')),
      payload,
      execute: async () => ({
        status: 201,
        body: { request: await requestHelp(startupId, user.id, payload) },
      }),
    })

    if (result.replayed) {
      res.setHeader('Idempotent-Replayed', 'true')
    } else {
      await recordAudit({
        actorId: user.id,
        action: 'help.requested',
        entityType: 'startup',
        entityId: startupId,
        metadata: { kind: payload.kind, requestId: result.body.request.id },
        context: auditContext(req),
      })
    }

    res.status(result.status).json(result.body)
  },
)
