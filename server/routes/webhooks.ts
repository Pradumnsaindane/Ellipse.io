import { Router } from 'express'
import { HttpError } from '../lib.ts'
import { log } from '../logger.ts'
import {
  isStripeEnabled,
  processStripeEvent,
  verifyStripeWebhook,
} from '../services/payment-service.ts'

export const webhooksRouter = Router()

/**
 * Mounted with a raw-body parser in app.ts BEFORE express.json(): Stripe
 * signs the exact bytes it sent, so any JSON re-serialisation would break
 * signature verification. The signature check happens before any database
 * write; unauthenticated bodies never reach the ledger.
 */
webhooksRouter.post('/stripe', (req, res, next) => {
  void (async () => {
    if (!isStripeEnabled()) {
      throw new HttpError(404, 'NOT_FOUND', 'Webhook endpoint not found.')
    }
    const signature = req.get('stripe-signature')
    if (!signature) {
      throw new HttpError(400, 'INVALID_SIGNATURE', 'Missing Stripe signature.')
    }
    const rawBody = req.body as Buffer
    if (!Buffer.isBuffer(rawBody)) {
      throw new HttpError(400, 'INVALID_SIGNATURE', 'Expected a raw request body.')
    }

    const event = verifyStripeWebhook(rawBody, signature)
    const result = await processStripeEvent(event)
    log('info', 'stripe_webhook_processed', {
      eventId: event.id,
      type: event.type,
      duplicate: result.duplicate,
      settled: result.settled,
    })
    res.json({ received: true })
  })().catch(next)
})
