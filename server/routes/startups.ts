import { Router } from 'express'
import { authUser, requireAuth } from '../auth.ts'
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

export const startupsRouter = Router()

function param(value: string | string[]): string {
  return Array.isArray(value) ? (value[0] ?? '') : value
}

startupsRouter.get('/', (req, res) => {
  const query = parseBody(listStartupsQuerySchema, req.query)
  res.json(listStartups(query))
})

startupsRouter.get('/featured', (_req, res) => {
  res.json({ items: featuredStartups() })
})

startupsRouter.get('/:slug', (req, res) => {
  res.json(getStartupBySlug(param(req.params.slug), req.user?.id))
})

startupsRouter.post('/', requireAuth, (req, res) => {
  const user = authUser(req)
  const data = parseBody(startupSchema, req.body)
  const startup = createStartup(user.id, data)

  recordAudit({
    actorId: user.id,
    action: 'startup.created',
    entityType: 'startup',
    entityId: startup.id,
    metadata: { name: startup.name, status: startup.status },
    context: auditContext(req),
  })

  res.status(201).json({ startup })
})

startupsRouter.patch('/:id', requireAuth, (req, res) => {
  const user = authUser(req)
  const startupId = param(req.params.id)
  const data = parseBody(updateStartupSchema, req.body)
  const startup = updateStartup(startupId, user.id, data)

  recordAudit({
    actorId: user.id,
    action: 'startup.updated',
    entityType: 'startup',
    entityId: startupId,
    metadata: { fields: Object.keys(data), status: startup.status },
    context: auditContext(req),
  })

  res.json({ startup })
})

startupsRouter.delete('/:id', requireAuth, (req, res) => {
  const user = authUser(req)
  const startupId = param(req.params.id)
  deleteStartup(startupId, user.id)

  recordAudit({
    actorId: user.id,
    action: 'startup.deleted',
    entityType: 'startup',
    entityId: startupId,
    context: auditContext(req),
  })

  res.json({ ok: true })
})

startupsRouter.post('/:id/fund', requireAuth, (req, res) => {
  const user = authUser(req)
  const startupId = param(req.params.id)
  const data = parseBody(fundSchema, req.body)

  const result = withIdempotency({
    userId: user.id,
    scope: `startup:${startupId}:fund`,
    key: parseIdempotencyKey(req.get('idempotency-key')),
    payload: data,
    execute: () => ({
      status: 201,
      body: recordFunding(startupId, user.id, data),
    }),
  })

  if (result.replayed) {
    res.setHeader('Idempotent-Replayed', 'true')
  } else {
    recordAudit({
      actorId: user.id,
      action: 'funding.committed',
      entityType: 'startup',
      entityId: startupId,
      metadata: { amount: data.amount, pledgeId: result.body.pledge.id },
      context: auditContext(req),
    })
  }

  res.status(result.status).json(result.body)
})

startupsRouter.post('/:id/help', requireAuth, (req, res) => {
  const user = authUser(req)
  const startupId = param(req.params.id)
  const data = parseBody(helpSchema, req.body)

  const result = withIdempotency({
    userId: user.id,
    scope: `startup:${startupId}:help`,
    key: parseIdempotencyKey(req.get('idempotency-key')),
    payload: data,
    execute: () => ({
      status: 201,
      body: { request: requestHelp(startupId, user.id, data) },
    }),
  })

  if (result.replayed) {
    res.setHeader('Idempotent-Replayed', 'true')
  } else {
    recordAudit({
      actorId: user.id,
      action: 'help.requested',
      entityType: 'startup',
      entityId: startupId,
      metadata: { kind: data.kind, requestId: result.body.request.id },
      context: auditContext(req),
    })
  }

  res.status(result.status).json(result.body)
})
