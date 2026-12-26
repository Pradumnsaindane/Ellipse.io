import { Router } from 'express'
import { clearSessionCookie, requireAuth, SESSION_COOKIE, setSessionCookie } from '../auth.ts'
import { config } from '../config.ts'
import { parseBody } from '../lib.ts'
import { auditContext, recordAudit } from '../services/audit-service.ts'
import {
  authenticate,
  forgotPasswordSchema,
  loginSchema,
  logoutUser,
  registerSchema,
  registerUser,
  requestPasswordReset,
  resendVerificationEmail,
  resetPassword,
  resetPasswordSchema,
  verifyEmailSchema,
  verifyEmailToken,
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
  if (previous) await logoutUser(previous)
  setSessionCookie(res, result.token, result.expiresAt)

  await recordAudit({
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
  if (previous) await logoutUser(previous)
  setSessionCookie(res, result.token, result.expiresAt)

  await recordAudit({
    actorId: result.user.id,
    action: 'auth.login',
    entityType: 'user',
    entityId: result.user.id,
    context: auditContext(req),
  })

  res.json({ user: result.user })
})

authRouter.post('/logout', async (req, res) => {
  const actorId = req.user?.id ?? null
  await logoutUser(req.cookies?.[SESSION_COOKIE] as string | undefined)
  clearSessionCookie(res)
  await recordAudit({
    actorId,
    action: 'auth.logout',
    entityType: 'session',
    context: auditContext(req),
  })
  res.json({ ok: true })
})

authRouter.get('/me', (req, res) => {
  res.json({
    user: req.user,
    demoMode: config.demoMode,
    emailVerificationRequired: config.emailVerificationRequired,
  })
})

authRouter.post('/verify-email', async (req, res) => {
  const data = parseBody(verifyEmailSchema, req.body)
  const userId = await verifyEmailToken(data.token)

  await recordAudit({
    actorId: userId,
    action: 'auth.email_verified',
    entityType: 'user',
    entityId: userId,
    context: auditContext(req),
  })

  res.json({ ok: true })
})

authRouter.post('/resend-verification', requireAuth, async (req, res) => {
  const user = req.user!
  const queued = await resendVerificationEmail(user.id)

  if (queued) {
    await recordAudit({
      actorId: user.id,
      action: 'auth.verification_resent',
      entityType: 'user',
      entityId: user.id,
      context: auditContext(req),
    })
  }

  // The response is identical when the account is already verified or the
  // one-minute cooldown suppressed a duplicate, so the endpoint is not an
  // account-state oracle.
  res.json({ ok: true })
})

authRouter.post('/forgot-password', async (req, res) => {
  const data = parseBody(forgotPasswordSchema, req.body)
  await verifyTurnstile(data.turnstileToken, req.ip)
  await requestPasswordReset(data.email)

  await recordAudit({
    action: 'auth.password_reset_requested',
    entityType: 'email',
    context: auditContext(req),
  })

  // Deliberately identical for registered and unknown addresses.
  res.json({ ok: true })
})

authRouter.post('/reset-password', async (req, res) => {
  const data = parseBody(resetPasswordSchema, req.body)
  const userId = await resetPassword(data.token, data.password)

  await recordAudit({
    actorId: userId,
    action: 'auth.password_reset',
    entityType: 'user',
    entityId: userId,
    context: auditContext(req),
  })

  clearSessionCookie(res)
  res.json({ ok: true })
})
