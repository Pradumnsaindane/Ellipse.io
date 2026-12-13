import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import {
  SESSION_COOKIE,
  clearSessionCookie,
  createSession,
  destroySession,
  hashPassword,
  setSessionCookie,
  verifyPassword,
} from '../auth.ts'
import { getOne, nowIso, run, type UserRow } from '../db.ts'
import { asyncHandler, HttpError, parseBody } from '../lib.ts'
import { toPublicUser } from '../serialize.ts'

export const authRouter = Router()

const emailSchema = z
  .string()
  .trim()
  .min(3)
  .max(160)
  .email('Enter a valid email address.')
  .transform((value) => value.toLowerCase())

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(80),
  email: emailSchema,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password is too long.'),
})

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(128),
})

authRouter.post(
  '/register',
  asyncHandler(async (req, res) => {
    const data = parseBody(registerSchema, req.body)
    const existing = getOne<UserRow>('SELECT id FROM users WHERE email = ?', [data.email])
    if (existing) {
      throw new HttpError(409, 'EMAIL_TAKEN', 'An account with this email already exists.')
    }

    const id = `usr_${randomUUID()}`
    const now = nowIso()
    run(
      `INSERT INTO users (id, name, email, password_hash, avatar_url, bio, role, created_at)
       VALUES (?, ?, ?, ?, NULL, NULL, 'founder', ?)`,
      [id, data.name, data.email, hashPassword(data.password), now],
    )

    const session = createSession(id)
    setSessionCookie(res, session.token, session.expiresAt)
    const user = getOne<UserRow>('SELECT * FROM users WHERE id = ?', [id])
    res.status(201).json({ user: toPublicUser(user!) })
  }),
)

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const data = parseBody(loginSchema, req.body)
    const user = getOne<UserRow>('SELECT * FROM users WHERE email = ?', [data.email])
    if (!user || !verifyPassword(data.password, user.password_hash)) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.')
    }

    const session = createSession(user.id)
    setSessionCookie(res, session.token, session.expiresAt)
    res.json({ user: toPublicUser(user) })
  }),
)

authRouter.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const token = req.cookies?.[SESSION_COOKIE] as string | undefined
    destroySession(token)
    clearSessionCookie(res)
    res.json({ ok: true })
  }),
)

authRouter.get('/me', (req, res) => {
  res.json({ user: req.user })
})
