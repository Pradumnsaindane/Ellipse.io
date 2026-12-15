import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import {
  createSession,
  destroySession,
  DUMMY_PASSWORD_HASH,
  hashPassword,
  toAuthUser,
  verifyPassword,
  type AuthUser,
} from '../auth.ts'
import { config } from '../config.ts'
import { getOne, nowIso, run, type UserRow } from '../db.ts'
import { HttpError } from '../lib.ts'
import { welcomeEmail } from './email-templates.ts'
import { queueEmail } from './notification-service.ts'

const emailSchema = z
  .string()
  .trim()
  .min(3)
  .max(160)
  .email('Enter a valid email address.')
  .transform((value) => value.toLowerCase())

/** Optional so local development works without a Turnstile secret. */
const turnstileToken = z.string().trim().max(4096).optional()

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(80),
  email: emailSchema,
  password: z
    .string()
    .min(12, 'Use at least 12 characters for your password.')
    .max(128, 'Password is too long.'),
  turnstileToken,
})

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(128),
  turnstileToken,
})

export interface AuthResult {
  user: AuthUser
  token: string
  expiresAt: Date
}

/** Create a founder account and its first session. */
export async function registerUser(data: z.infer<typeof registerSchema>): Promise<AuthResult> {
  const existing = getOne<{ id: string }>('SELECT id FROM users WHERE email = ?', [data.email])
  if (existing) {
    throw new HttpError(409, 'EMAIL_TAKEN', 'An account with this email already exists.')
  }

  const id = `usr_${randomUUID()}`
  const passwordHash = await hashPassword(data.password)
  run(
    `INSERT INTO users (id, name, email, password_hash, avatar_url, bio, role, created_at)
     VALUES (?, ?, ?, ?, NULL, NULL, 'founder', ?)`,
    [id, data.name, data.email, passwordHash, nowIso()],
  )

  const session = createSession(id)
  const user = getOne<UserRow>('SELECT * FROM users WHERE id = ?', [id])
  queueEmail({
    to: data.email,
    ...welcomeEmail({ name: data.name, dashboardUrl: `${config.appUrl}/dashboard` }),
  })
  return { user: toAuthUser(user!), token: session.token, expiresAt: session.expiresAt }
}

/** Verify credentials and issue a new session. */
export async function authenticate(data: z.infer<typeof loginSchema>): Promise<AuthResult> {
  const user = getOne<UserRow>('SELECT * FROM users WHERE email = ?', [data.email])
  if (!user) {
    // Burn the same CPU as a real password check to avoid a timing oracle.
    await verifyPassword(data.password, DUMMY_PASSWORD_HASH)
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.')
  }
  if (!(await verifyPassword(data.password, user.password_hash))) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.')
  }

  const session = createSession(user.id)
  return { user: toAuthUser(user), token: session.token, expiresAt: session.expiresAt }
}

/** Invalidate the current session identifier. */
export function logoutUser(token: string | undefined): void {
  destroySession(token)
}
