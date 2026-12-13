import { Router } from 'express'
import { clearSessionCookie, SESSION_COOKIE, setSessionCookie } from '../auth.ts'
import { parseBody } from '../lib.ts'
import {
  authenticate,
  loginSchema,
  logoutUser,
  registerSchema,
  registerUser,
} from '../services/auth-service.ts'

export const authRouter = Router()

authRouter.post('/register', (req, res) => {
  const data = parseBody(registerSchema, req.body)
  const result = registerUser(data)
  setSessionCookie(res, result.token, result.expiresAt)
  res.status(201).json({ user: result.user })
})

authRouter.post('/login', (req, res) => {
  const data = parseBody(loginSchema, req.body)
  const result = authenticate(data)
  setSessionCookie(res, result.token, result.expiresAt)
  res.json({ user: result.user })
})

authRouter.post('/logout', (req, res) => {
  logoutUser(req.cookies?.[SESSION_COOKIE] as string | undefined)
  clearSessionCookie(res)
  res.json({ ok: true })
})

authRouter.get('/me', (req, res) => {
  res.json({ user: req.user })
})
