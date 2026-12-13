import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const dataDir = resolve(root, 'server', 'data')
mkdirSync(dataDir, { recursive: true })

const dbPath = process.env.DATABASE_PATH ?? resolve(dataDir, 'ellipse.db')
export const db = new DatabaseSync(dbPath)

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
`)

const schema = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  avatar_url TEXT,
  bio TEXT,
  role TEXT NOT NULL DEFAULT 'founder',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS startups (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  tagline TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  stage TEXT NOT NULL,
  location TEXT,
  website TEXT,
  logo_url TEXT,
  cover_url TEXT,
  pitch_deck_url TEXT,
  founded_year INTEGER,
  team_size INTEGER,
  problem TEXT,
  solution TEXT,
  market TEXT,
  business_model TEXT,
  traction TEXT,
  funding_goal_cents INTEGER NOT NULL DEFAULT 0,
  funded_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_startups_status_created ON startups(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_startups_category ON startups(category);
CREATE INDEX IF NOT EXISTS idx_startups_owner ON startups(owner_id);
CREATE INDEX IF NOT EXISTS idx_startups_funded ON startups(funded_cents DESC);

CREATE TABLE IF NOT EXISTS funding (
  id TEXT PRIMARY KEY,
  startup_id TEXT NOT NULL REFERENCES startups(id) ON DELETE CASCADE,
  investor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'committed',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_funding_startup ON funding(startup_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_funding_investor ON funding(investor_id, created_at DESC);

CREATE TABLE IF NOT EXISTS help_requests (
  id TEXT PRIMARY KEY,
  startup_id TEXT NOT NULL REFERENCES startups(id) ON DELETE CASCADE,
  requester_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  message TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_help_startup ON help_requests(startup_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_help_requester ON help_requests(requester_id, created_at DESC);
`

export function initDb(): void {
  db.exec(schema)
}

export type SqlValue = string | number | bigint | null | Uint8Array

export function getOne<T>(sql: string, params: SqlValue[] = []): T | undefined {
  return db.prepare(sql).get(...params) as T | undefined
}

export function getAll<T>(sql: string, params: SqlValue[] = []): T[] {
  return db.prepare(sql).all(...params) as T[]
}

export function run(sql: string, params: SqlValue[] = []) {
  return db.prepare(sql).run(...params)
}

export function transaction<T>(fn: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export interface UserRow {
  id: string
  name: string
  email: string
  password_hash: string
  avatar_url: string | null
  bio: string | null
  role: string
  created_at: string
}

export interface StartupRow {
  id: string
  owner_id: string
  name: string
  slug: string
  tagline: string
  description: string
  category: string
  stage: string
  location: string | null
  website: string | null
  logo_url: string | null
  cover_url: string | null
  pitch_deck_url: string | null
  founded_year: number | null
  team_size: number | null
  problem: string | null
  solution: string | null
  market: string | null
  business_model: string | null
  traction: string | null
  funding_goal_cents: number
  funded_cents: number
  currency: string
  status: string
  created_at: string
  updated_at: string
}

export interface FundingRow {
  id: string
  startup_id: string
  investor_id: string
  amount_cents: number
  message: string | null
  status: string
  created_at: string
}

export interface HelpRow {
  id: string
  startup_id: string
  requester_id: string
  kind: string
  message: string
  contact_email: string
  status: string
  created_at: string
}

export function nowIso(): string {
  return new Date().toISOString()
}
