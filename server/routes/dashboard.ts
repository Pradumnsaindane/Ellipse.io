import { Router } from 'express'
import { authUser, requireAuth } from '../auth.ts'
import { getDashboard } from '../services/dashboard-service.ts'

export const dashboardRouter = Router()

dashboardRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  next()
})

dashboardRouter.get('/', requireAuth, (req, res) => {
  res.json(getDashboard(authUser(req).id))
})
