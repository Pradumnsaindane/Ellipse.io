import { randomBytes, randomUUID } from 'node:crypto'
import { z } from 'zod'
import {
  createSession,
  destroySession,
  DUMMY_PASSWORD_HASH,
  hashPassword,
  hashToken,
  toAuthUser,
  verifyPassword,
  type AuthUser,
} from '../auth.ts'
import { config } from '../config.ts'
import { getOne, nowIso, run, transaction, type UserRow } from '../db.ts'
import { HttpError } from '../lib.ts'
import {
  passwordChangedEmail,
  passwordResetEmail,
  verificationEmail,
  welcomeEmail,
} from './email-templates.ts'
import { queueEmail } from './notification-service.ts'

const emailSchema = z
  .string()
  .trim()
  .min(3)
  .max(160)
  .email('Enter a valid email address.')
  .transform((value) => value.toLowerCase())

const passwordSchema = z
  .string()
  .min(12, 'Use at least 12 characters for your password.')
  .max(128, 'Password is too long.')

/** Optional so local development works without a Turnstile secret. */
const turnstileToken = z.string().trim().max(4096).optional()

const authTokenSchema = z
  .string()
  .trim()
  .min(20, 'This link is invalid.')
  .max(200, 'This link is invalid.')

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(80),
  email: emailSchema,
  password: passwordSchema,
  turnstileToken,
})

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(128),
  turnstileToken,
})

export const verifyEmailSchema = z.object({ token: authTokenSchema })

export const forgotPasswordSchema = z.object({
  email: emailSchema,
  turnstileToken,
})

export const resetPasswordSchema = z.object({
  token: authTokenSchema,
  password: passwordSchema,
})

export interface AuthResult {
  user: AuthUser
  token: string
  expiresAt: Date
}

type AuthTokenPurpose = 'verify_email' | 'reset_password'

interface AuthTokenRow {
  id: string
  user_id: string
  purpose: AuthTokenPurpose
  expires_at: string
  created_at: string
  consumed_at: string | null
}

const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000
/** Repeated clicks must not send a new email on every request. */
const EMAIL_COOLDOWN_MS = 60 * 1000

/**
 * Raw tokens are only ever sent by email. The database stores their SHA-256
 * hash, so a leaked database backup cannot be replayed to reset passwords.
 */
async function issueAuthToken(userId: string, purpose: AuthTokenPurpose, ttlMs: number): Promise<string> {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + ttlMs).toISOString()

  await transaction(async () => {
    await run('DELETE FROM auth_tokens WHERE user_id = ? AND purpose = ?', [userId, purpose])
    await run(
      `INSERT INTO auth_tokens (id, user_id, purpose, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [hashToken(token), userId, purpose, expiresAt, nowIso()],
    )
  })

  return token
}

async function readAuthToken(token: string, purpose: AuthTokenPurpose): Promise<AuthTokenRow> {
  const row = await getOne<AuthTokenRow>(
    'SELECT * FROM auth_tokens WHERE id = ? AND purpose = ?',
    [hashToken(token), purpose],
  )
  if (!row) {
    throw new HttpError(400, 'INVALID_TOKEN', 'This link is invalid. Request a new one.')
  }
  if (row.consumed_at) {
    throw new HttpError(400, 'INVALID_TOKEN', 'This link has already been used. Request a new one.')
  }
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    throw new HttpError(400, 'EXPIRED_TOKEN', 'This link has expired. Request a new one.')
  }
  return row
}

async function recentToken(userId: string, purpose: AuthTokenPurpose): Promise<boolean> {
  const row = await getOne<{ id: string }>(
    `SELECT id FROM auth_tokens
     WHERE user_id = ? AND purpose = ? AND consumed_at IS NULL AND created_at > ?`,
    [userId, purpose, new Date(Date.now() - EMAIL_COOLDOWN_MS).toISOString()],
  )
  return Boolean(row)
}

async function sendVerificationEmail(user: UserRow): Promise<void> {
  await transaction(async () => {
    const token = await issueAuthToken(user.id, 'verify_email', EMAIL_VERIFICATION_TTL_MS)
    await queueEmail({
      to: user.email,
      ...verificationEmail({
        name: user.name,
        verifyUrl: `${config.appUrl}/verify-email?token=${encodeURIComponent(token)}`,
      }),
    })
  })
}

/** Create a founder account and its first session. */
export async function registerUser(data: z.infer<typeof registerSchema>): Promise<AuthResult> {
  const existing = await getOne<{ id: string }>('SELECT id FROM users WHERE email = ?', [data.email])
  if (existing) {
    throw new HttpError(409, 'EMAIL_TAKEN', 'An account with this email already exists.')
  }

  const id = `usr_${randomUUID()}`
  const passwordHash = await hashPassword(data.password)
  try {
    return await transaction(async () => {
      await run(
        `INSERT INTO users (id, name, email, password_hash, avatar_url, bio, role, created_at)
         VALUES (?, ?, ?, ?, NULL, NULL, 'founder', ?)`,
        [id, data.name, data.email, passwordHash, nowIso()],
      )

      const session = await createSession(id)
      const user = (await getOne<UserRow>('SELECT * FROM users WHERE id = ?', [id]))!
      await sendVerificationEmail(user)
      return { user: toAuthUser(user), token: session.token, expiresAt: session.expiresAt }
    })
  } catch (error) {
    if (await getOne<{ id: string }>('SELECT id FROM users WHERE email = ?', [data.email])) {
      throw new HttpError(409, 'EMAIL_TAKEN', 'An account with this email already exists.')
    }
    throw error
  }
}

/** Verify credentials and issue a new session. */
export async function authenticate(data: z.infer<typeof loginSchema>): Promise<AuthResult> {
  const user = await getOne<UserRow>('SELECT * FROM users WHERE email = ?', [data.email])
  if (!user) {
    // Burn the same CPU as a real password check to avoid a timing oracle.
    await verifyPassword(data.password, DUMMY_PASSWORD_HASH)
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.')
  }
  if (!(await verifyPassword(data.password, user.password_hash))) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.')
  }

  const session = await createSession(user.id)
  return { user: toAuthUser(user), token: session.token, expiresAt: session.expiresAt }
}

/** Invalidate the current session identifier. */
export async function logoutUser(token: string | undefined): Promise<void> {
  await destroySession(token)
}

/**
 * Marks the address verified. Tokens are single-use and consumed in the same
 * transaction as the user update, so a retry cannot grant a second action.
 */
export async function verifyEmailToken(token: string): Promise<string> {
  const row = await readAuthToken(token, 'verify_email')
  const user = await getOne<UserRow>('SELECT * FROM users WHERE id = ?', [row.user_id])
  if (!user) {
    throw new HttpError(400, 'INVALID_TOKEN', 'This link is invalid. Request a new one.')
  }

  await transaction(async () => {
    const now = nowIso()
    const consumed = await run(
      'UPDATE auth_tokens SET consumed_at = ? WHERE id = ? AND consumed_at IS NULL AND expires_at > ?',
      [now, row.id, now],
    )
    if (Number(consumed.changes) !== 1) {
      throw new HttpError(400, 'INVALID_TOKEN', 'This link has already been used. Request a new one.')
    }
    await run('UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?', [
      now,
      row.user_id,
    ])
    if (!user.email_verified_at) {
      await queueEmail({
        to: user.email,
        ...welcomeEmail({
          name: user.name,
          dashboardUrl: `${config.appUrl}/dashboard`,
        }),
      })
    }
  })

  return row.user_id
}

/** Returns true only when a new email was actually queued. */
export async function resendVerificationEmail(userId: string): Promise<boolean> {
  const user = await getOne<UserRow>('SELECT * FROM users WHERE id = ?', [userId])
  if (!user || user.email_verified_at) return false
  if (await recentToken(user.id, 'verify_email')) return false
  await sendVerificationEmail(user)
  return true
}

/**
 * Always resolves successfully, whether or not the address exists. The caller
 * returns the same response either way, which prevents account enumeration.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  await transaction(async () => {
    const user = await getOne<UserRow>('SELECT * FROM users WHERE email = ?', [email])
    if (!user || await recentToken(user.id, 'reset_password')) return

    const token = await issueAuthToken(user.id, 'reset_password', PASSWORD_RESET_TTL_MS)
    await queueEmail({
      to: user.email,
      ...passwordResetEmail({
        name: user.name,
        resetUrl: `${config.appUrl}/reset-password?token=${encodeURIComponent(token)}`,
      }),
    })
  })
}

/**
 * Sets a new password, proves email ownership (the link was delivered there),
 * and invalidates every existing session and unused reset token.
 */
export async function resetPassword(token: string, password: string): Promise<string> {
  const row = await readAuthToken(token, 'reset_password')
  const user = await getOne<UserRow>('SELECT * FROM users WHERE id = ?', [row.user_id])
  if (!user) {
    throw new HttpError(400, 'INVALID_TOKEN', 'This link is invalid. Request a new one.')
  }

  const passwordHash = await hashPassword(password)
  const now = nowIso()
  await transaction(async () => {
    const consumed = await run(
      'UPDATE auth_tokens SET consumed_at = ? WHERE id = ? AND consumed_at IS NULL AND expires_at > ?',
      [now, row.id, now],
    )
    if (Number(consumed.changes) !== 1) {
      throw new HttpError(400, 'INVALID_TOKEN', 'This link has already been used. Request a new one.')
    }
    await run(
      'UPDATE users SET password_hash = ?, email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?',
      [passwordHash, now, user.id],
    )
    await run('DELETE FROM sessions WHERE user_id = ?', [user.id])
    await run('DELETE FROM auth_tokens WHERE user_id = ? AND purpose = ? AND consumed_at IS NULL', [
      user.id,
      'reset_password',
    ])
    await queueEmail({
      to: user.email,
      ...passwordChangedEmail({ name: user.name, loginUrl: `${config.appUrl}/login` }),
    })
  })
  return user.id
}

/** Called on boot and hourly with the session purge. */
export async function purgeExpiredAuthTokens(): Promise<number> {
  const result = await run(
    `DELETE FROM auth_tokens
     WHERE expires_at < ? OR (consumed_at IS NOT NULL AND consumed_at < ?)`,
    [nowIso(), new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()],
  )
  return Number(result.changes)
}
