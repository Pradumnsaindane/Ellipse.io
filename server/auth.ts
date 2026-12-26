import {
  createHash,
  randomBytes,
  scrypt,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'
import { promisify } from 'node:util'
import type { NextFunction, Request, Response } from 'express'
import { config } from './config.ts'
import { getOne, nowIso, run, type UserRow } from './db.ts'
import { HttpError } from './lib.ts'

/** Async hashing keeps login/registration from blocking the event loop. */
const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>

// The __Host- prefix prevents a compromised sibling subdomain from setting or
// shadowing the session cookie. It requires Secure, so development keeps the
// plain name over http://localhost.
export const SESSION_COOKIE = config.isProduction ? '__Host-ellipse_session' : 'ellipse_session'
const SESSION_DAYS = config.sessionDays

/**
 * Used when an email does not exist so login performs the same scrypt work
 * either way. Without this, response timing leaks which emails are registered.
 */
const DUMMY_SALT = '00000000000000000000000000000000'
export const DUMMY_PASSWORD_HASH = `${DUMMY_SALT}:${scryptSync(
  'ellipse-dummy-password',
  DUMMY_SALT,
  64,
).toString('hex')}`

export interface AuthUser {
  id: string
  name: string
  email: string
  avatarUrl: string | null
  bio: string | null
  role: string
  createdAt: string
  emailVerified: boolean
}

interface SessionUserRow extends UserRow {
  session_id: string
  expires_at: string
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex')
  const hash = await scryptAsync(password, salt, 64)
  return `${salt}:${hash.toString('hex')}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const candidate = await scryptAsync(password, salt, 64)
  const expected = Buffer.from(hash, 'hex')
  if (candidate.length !== expected.length) return false
  return timingSafeEqual(candidate, expected)
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  await run(
    'INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
    [hashToken(token), userId, expiresAt.toISOString(), nowIso()],
  )
  return { token, expiresAt }
}

export function setSessionCookie(res: Response, token: string, expiresAt: Date): void {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    expires: expiresAt,
    path: '/',
    priority: 'high',
  })
}

export function clearSessionCookie(res: Response): void {
  // __Host- cookies must be cleared with Secure set or the browser ignores it.
  res.clearCookie(SESSION_COOKIE, {
    path: '/',
    secure: config.isProduction,
    sameSite: 'lax',
  })
}

export async function destroySession(token: string | undefined): Promise<void> {
  if (!token) return
  await run('DELETE FROM sessions WHERE id = ?', [hashToken(token)])
}

/** Called on boot and hourly; keeps the sessions table bounded. */
export async function purgeExpiredSessions(): Promise<number> {
  const result = await run('DELETE FROM sessions WHERE expires_at < ?', [nowIso()])
  return Number(result.changes)
}

export function toAuthUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    role: row.role,
    createdAt: row.created_at,
    emailVerified: Boolean(row.email_verified_at),
  }
}

export async function attachUser(req: Request, _res: Response, next: NextFunction): Promise<void> {
  req.user = null
  const token = req.cookies?.[SESSION_COOKIE] as string | undefined
  if (token) {
    const row = await getOne<SessionUserRow>(
      `SELECT u.*, s.id AS session_id, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.id = ?`,
      [hashToken(token)],
    )
    if (row) {
      if (new Date(row.expires_at).getTime() > Date.now()) {
        req.user = toAuthUser(row)
      } else {
        await run('DELETE FROM sessions WHERE id = ?', [row.session_id])
      }
    }
  }

  // Demo mode removes the login wall: visitors without a session act as the
  // seeded founder. Any real session still wins, so auth keeps working when
  // the flag is turned off.
  if (!req.user && config.demoMode) {
    // Only the exact demo account is shared. Falling back to the first user
    // would silently expose a real founder's account if demo mode were
    // enabled by mistake.
    const demo = await getOne<UserRow>('SELECT * FROM users WHERE email = ?', [config.demoUserEmail])
    if (demo) req.user = toAuthUser(demo)
  }

  next()
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new HttpError(401, 'UNAUTHORIZED', 'Please sign in to continue.'))
    return
  }
  next()
}

export function authUser(req: Request): AuthUser {
  if (!req.user) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Please sign in to continue.')
  }
  return req.user
}

/**
 * Publishing and money-like actions require proof that the account owns its
 * email address. Ownership of existing accounts is grandfathered by migration
 * 003; only new registrations start unverified.
 *
 * Temporary escape hatch: when EMAIL_VERIFICATION_REQUIRED=false, this gate
 * is bypassed (authentication is still required). Verification state itself
 * is never altered by the bypass — accounts remain unverified until they
 * confirm via the token flow or a password reset.
 */
export function requireVerifiedEmail(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new HttpError(401, 'UNAUTHORIZED', 'Please sign in to continue.'))
    return
  }
  if (config.emailVerificationRequired && !req.user.emailVerified) {
    next(
      new HttpError(
        403,
        'EMAIL_NOT_VERIFIED',
        'Verify your email address to publish, fund, or offer help. Check your inbox or resend the verification email.',
      ),
    )
    return
  }
  next()
}
