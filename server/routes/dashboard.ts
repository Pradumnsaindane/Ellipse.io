import { Router } from 'express'
import { authUser, requireAuth } from '../auth.ts'
import { getDashboard } from '../services/dashboard-service.ts'

export const dashboardRouter = Router()

dashboardRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  next()
})

dashboardRouter.get('/', requireAuth, async (req, res) => {
  res.json(await getDashboard(authUser(req).id))
})
