import { Router } from 'express'
import { authUser, requireAuth } from '../auth.ts'
import { parseBody } from '../lib.ts'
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
  res.status(201).json({ startup: createStartup(user.id, data) })
})

startupsRouter.patch('/:id', requireAuth, (req, res) => {
  const user = authUser(req)
  const data = parseBody(updateStartupSchema, req.body)
  res.json({ startup: updateStartup(param(req.params.id), user.id, data) })
})

startupsRouter.delete('/:id', requireAuth, (req, res) => {
  const user = authUser(req)
  deleteStartup(param(req.params.id), user.id)
  res.json({ ok: true })
})

startupsRouter.post('/:id/fund', requireAuth, (req, res) => {
  const user = authUser(req)
  const data = parseBody(fundSchema, req.body)
  res.status(201).json(recordFunding(param(req.params.id), user.id, data))
})

startupsRouter.post('/:id/help', requireAuth, (req, res) => {
  const user = authUser(req)
  const data = parseBody(helpSchema, req.body)
  res.status(201).json({ request: requestHelp(param(req.params.id), user.id, data) })
})
