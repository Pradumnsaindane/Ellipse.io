import { Router } from 'express'
import { clearSessionCookie, SESSION_COOKIE, setSessionCookie } from '../auth.ts'
import { config } from '../config.ts'
import { parseBody } from '../lib.ts'
import { auditContext, recordAudit } from '../services/audit-service.ts'
import {
  authenticate,
  loginSchema,
  logoutUser,
  registerSchema,
  registerUser,
} from '../services/auth-service.ts'
import { verifyTurnstile } from '../services/turnstile-service.ts'

export const authRouter = Router()

authRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  next()
})

authRouter.post('/register', async (req, res) => {
  const data = parseBody(registerSchema, req.body)
  await verifyTurnstile(data.turnstileToken, req.ip)
  const previous = req.cookies?.[SESSION_COOKIE] as string | undefined
  const result = await registerUser(data)
  if (previous) logoutUser(previous)
  setSessionCookie(res, result.token, result.expiresAt)

  recordAudit({
    actorId: result.user.id,
    action: 'auth.register',
    entityType: 'user',
    entityId: result.user.id,
    context: auditContext(req),
  })

  res.status(201).json({ user: result.user })
})

authRouter.post('/login', async (req, res) => {
  const data = parseBody(loginSchema, req.body)
  await verifyTurnstile(data.turnstileToken, req.ip)
  const previous = req.cookies?.[SESSION_COOKIE] as string | undefined
  const result = await authenticate(data)
  if (previous) logoutUser(previous)
  setSessionCookie(res, result.token, result.expiresAt)

  recordAudit({
    actorId: result.user.id,
    action: 'auth.login',
    entityType: 'user',
    entityId: result.user.id,
    context: auditContext(req),
  })

  res.json({ user: result.user })
})

authRouter.post('/logout', (req, res) => {
  const actorId = req.user?.id ?? null
  logoutUser(req.cookies?.[SESSION_COOKIE] as string | undefined)
  clearSessionCookie(res)
  recordAudit({
    actorId,
    action: 'auth.logout',
    entityType: 'session',
    context: auditContext(req),
  })
  res.json({ ok: true })
})

authRouter.get('/me', (req, res) => {
  res.json({ user: req.user, demoMode: config.demoMode })
})
