import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import { config } from './config.ts'
import { getOne, nowIso, run, type UserRow } from './db.ts'
import { HttpError } from './lib.ts'

export const SESSION_COOKIE = 'ellipse_session'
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
}

interface SessionUserRow extends UserRow {
  session_id: string
  expires_at: string
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const candidate = scryptSync(password, salt, 64)
  const expected = Buffer.from(hash, 'hex')
  if (candidate.length !== expected.length) return false
  return timingSafeEqual(candidate, expected)
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function createSession(userId: string): { token: string; expiresAt: Date } {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  run(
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
  res.clearCookie(SESSION_COOKIE, { path: '/' })
}

export function destroySession(token: string | undefined): void {
  if (!token) return
  run('DELETE FROM sessions WHERE id = ?', [hashToken(token)])
}

/** Called on boot and hourly; keeps the sessions table bounded. */
export function purgeExpiredSessions(): number {
  const result = run('DELETE FROM sessions WHERE expires_at < ?', [nowIso()])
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
  }
}

export function attachUser(req: Request, _res: Response, next: NextFunction): void {
  req.user = null
  const token = req.cookies?.[SESSION_COOKIE] as string | undefined
  if (token) {
    const row = getOne<SessionUserRow>(
      `SELECT u.*, s.id AS session_id, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.id = ?`,
      [hashToken(token)],
    )
    if (row) {
      if (new Date(row.expires_at).getTime() > Date.now()) {
        req.user = toAuthUser(row)
      } else {
        run('DELETE FROM sessions WHERE id = ?', [row.session_id])
      }
    }
  }

  // Demo mode removes the login wall: visitors without a session act as the
  // seeded founder. Any real session still wins, so auth keeps working when
  // the flag is turned off.
  if (!req.user && config.demoMode) {
    const demo =
      getOne<UserRow>('SELECT * FROM users WHERE email = ?', [config.demoUserEmail]) ??
      getOne<UserRow>('SELECT * FROM users ORDER BY created_at ASC LIMIT 1')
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
