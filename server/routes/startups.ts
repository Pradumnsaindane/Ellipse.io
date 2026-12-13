import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { authUser, requireAuth } from '../auth.ts'
import {
  getOne,
  getAll,
  nowIso,
  run,
  transaction,
  type StartupRow,
} from '../db.ts'
import { asyncHandler, HttpError, parseBody, slugify } from '../lib.ts'
import {
  progressPercent,
  toStartupDetail,
  toStartupSummary,
} from '../serialize.ts'

export const startupsRouter = Router()

export const CATEGORIES = [
  'AI & ML',
  'SaaS',
  'Fintech',
  'Health',
  'Climate',
  'Commerce',
  'Education',
  'Robotics',
  'Food & Beverage',
  'Space',
  'Logistics',
  'Other',
] as const

export const STAGES = [
  'Idea',
  'Pre-seed',
  'Seed',
  'Series A',
  'Series B+',
  'Revenue',
] as const

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR'] as const

const listQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(40).optional(),
  stage: z.string().trim().max(40).optional(),
  sort: z.enum(['newest', 'trending', 'most_funded', 'goal']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(24).default(9),
})

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => (value ? value : null))

const optionalUrl = z
  .string()
  .trim()
  .max(400)
  .optional()
  .nullable()
  .transform((value) => (value ? value : null))
  .refine((value) => value === null || /^https?:\/\//i.test(value), {
    message: 'Website must start with http:// or https://',
  })

const startupSchema = z.object({
  name: z.string().trim().min(2, 'Enter your startup name.').max(80),
  tagline: z.string().trim().min(10, 'Add a short tagline.').max(140),
  description: z
    .string()
    .trim()
    .min(40, 'Describe your startup in at least 40 characters.')
    .max(4000),
  category: z.enum(CATEGORIES, { message: 'Choose a category.' }),
  stage: z.enum(STAGES, { message: 'Choose a stage.' }),
  location: optionalText(120),
  website: optionalUrl,
  logoUrl: optionalUrl,
  coverUrl: optionalUrl,
  pitchDeckUrl: optionalUrl,
  foundedYear: z.coerce
    .number()
    .int()
    .min(1900)
    .max(2100)
    .optional()
    .nullable(),
  teamSize: z.coerce.number().int().min(1).max(1_000_000).optional().nullable(),
  problem: optionalText(4000),
  solution: optionalText(4000),
  market: optionalText(4000),
  businessModel: optionalText(4000),
  traction: optionalText(4000),
  fundingGoal: z.coerce.number().min(0).max(1_000_000_000).default(0),
  currency: z.enum(CURRENCIES).default('USD'),
  status: z.enum(['draft', 'published']).default('draft'),
})

const fundSchema = z.object({
  amount: z.coerce
    .number()
    .min(10, 'Minimum investment is $10.')
    .max(10_000_000, 'That amount is too large.'),
  message: z.string().trim().max(500).optional().or(z.literal('')),
})

const helpSchema = z.object({
  kind: z.enum(['mentorship', 'partnership', 'hiring', 'customers', 'other']),
  message: z
    .string()
    .trim()
    .min(10, 'Tell the founder how you can help.')
    .max(2000),
  contactEmail: z.string().trim().email('Enter a valid contact email.').max(160),
})

function param(value: string | string[]): string {
  return Array.isArray(value) ? (value[0] ?? '') : value
}

function uniqueSlug(name: string): string {
  const base = slugify(name)
  let candidate = base
  let counter = 2
  while (getOne<{ id: string }>('SELECT id FROM startups WHERE slug = ?', [candidate])) {
    candidate = `${base}-${counter}`
    counter += 1
  }
  return candidate
}

function startupWithOwner(id: string): StartupRow & Record<string, unknown> {
  const row = getOne<StartupRow & Record<string, unknown>>(
    `SELECT s.*, u.name AS owner_name, u.avatar_url AS owner_avatar,
            u.bio AS owner_bio, u.role AS owner_role
     FROM startups s JOIN users u ON u.id = s.owner_id
     WHERE s.id = ?`,
    [id],
  )
  if (!row) throw new HttpError(404, 'STARTUP_NOT_FOUND', 'Startup not found.')
  return row
}

function ownerRow(slug: string): StartupRow & Record<string, unknown> {
  const row = getOne<StartupRow & Record<string, unknown>>(
    `SELECT s.*, u.name AS owner_name, u.avatar_url AS owner_avatar,
            u.bio AS owner_bio, u.role AS owner_role
     FROM startups s JOIN users u ON u.id = s.owner_id
     WHERE s.slug = ?`,
    [slug],
  )
  if (!row) throw new HttpError(404, 'STARTUP_NOT_FOUND', 'Startup not found.')
  return row
}

startupsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = parseBody(listQuerySchema, req.query)
    const where: string[] = ["s.status = 'published'"]
    const params: Array<string | number> = []

    if (query.q) {
      where.push('(s.name LIKE ? OR s.tagline LIKE ? OR s.description LIKE ?)')
      const like = `%${query.q}%`
      params.push(like, like, like)
    }
    if (query.category && query.category !== 'All') {
      where.push('s.category = ?')
      params.push(query.category)
    }
    if (query.stage && query.stage !== 'All') {
      where.push('s.stage = ?')
      params.push(query.stage)
    }

    const whereSql = where.join(' AND ')
    const orderBy =
      query.sort === 'trending'
        ? 's.funded_cents DESC, s.created_at DESC'
        : query.sort === 'most_funded'
          ? 's.funded_cents DESC'
          : query.sort === 'goal'
            ? 's.funding_goal_cents DESC'
            : 's.created_at DESC'

    const totalRow = getOne<{ total: number }>(
      `SELECT COUNT(*) AS total FROM startups s WHERE ${whereSql}`,
      params,
    )
    const total = Number(totalRow?.total ?? 0)
    const offset = (query.page - 1) * query.limit

    const rows = getAll<StartupRow & Record<string, unknown>>(
      `SELECT s.*, u.name AS owner_name, u.avatar_url AS owner_avatar,
              u.bio AS owner_bio, u.role AS owner_role
       FROM startups s JOIN users u ON u.id = s.owner_id
       WHERE ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, query.limit, offset],
    )

    res.json({
      items: rows.map(toStartupSummary),
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
      categories: CATEGORIES,
      stages: STAGES,
    })
  }),
)

startupsRouter.get(
  '/featured',
  asyncHandler(async (_req, res) => {
    const rows = getAll<StartupRow & Record<string, unknown>>(
      `SELECT s.*, u.name AS owner_name, u.avatar_url AS owner_avatar,
              u.bio AS owner_bio, u.role AS owner_role
       FROM startups s JOIN users u ON u.id = s.owner_id
       WHERE s.status = 'published'
       ORDER BY s.funded_cents DESC, s.created_at DESC
       LIMIT 6`,
    )
    res.json({ items: rows.map(toStartupSummary) })
  }),
)

startupsRouter.get(
  '/:slug',
  asyncHandler(async (req, res) => {
    const row = ownerRow(param(req.params.slug))
    const isOwner = req.user?.id === row.owner_id
    if (row.status !== 'published' && !isOwner) {
      throw new HttpError(404, 'STARTUP_NOT_FOUND', 'Startup not found.')
    }

    const investorCount = Number(
      getOne<{ total: number }>('SELECT COUNT(*) AS total FROM funding WHERE startup_id = ?', [
        row.id,
      ])?.total ?? 0,
    )
    const helpCount = Number(
      getOne<{ total: number }>('SELECT COUNT(*) AS total FROM help_requests WHERE startup_id = ?', [
        row.id,
      ])?.total ?? 0,
    )
    const recentInvestors = getAll<{
      id: string
      amount_cents: number
      message: string | null
      created_at: string
      investor_name: string
      investor_avatar: string | null
    }>(
      `SELECT f.id, f.amount_cents, f.message, f.created_at,
              u.name AS investor_name, u.avatar_url AS investor_avatar
       FROM funding f JOIN users u ON u.id = f.investor_id
       WHERE f.startup_id = ?
       ORDER BY f.created_at DESC
       LIMIT 6`,
      [row.id],
    )

    res.json({
      startup: toStartupDetail(row, { investorCount, helpCount, recentInvestors }),
      isOwner,
    })
  }),
)

startupsRouter.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = authUser(req)
    const data = parseBody(startupSchema, req.body)
    const id = `stp_${randomUUID()}`
    const now = nowIso()

    run(
      `INSERT INTO startups (
        id, owner_id, name, slug, tagline, description, category, stage,
        location, website, logo_url, cover_url, pitch_deck_url, founded_year, team_size,
        problem, solution, market, business_model, traction,
        funding_goal_cents, funded_cents, currency, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
      [
        id,
        user.id,
        data.name,
        uniqueSlug(data.name),
        data.tagline,
        data.description,
        data.category,
        data.stage,
        data.location,
        data.website,
        data.logoUrl,
        data.coverUrl,
        data.pitchDeckUrl,
        data.foundedYear ?? null,
        data.teamSize ?? null,
        data.problem,
        data.solution,
        data.market,
        data.businessModel,
        data.traction,
        Math.round(data.fundingGoal * 100),
        data.currency,
        data.status,
        now,
        now,
      ],
    )

    res.status(201).json({ startup: toStartupSummary(startupWithOwner(id)) })
  }),
)

startupsRouter.patch(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = authUser(req)
    const existing = getOne<StartupRow>('SELECT * FROM startups WHERE id = ?', [param(req.params.id)])
    if (!existing) throw new HttpError(404, 'STARTUP_NOT_FOUND', 'Startup not found.')
    if (existing.owner_id !== user.id) {
      throw new HttpError(403, 'FORBIDDEN', 'You do not own this startup.')
    }

    const data = parseBody(startupSchema.partial(), req.body)
    const columns: Array<[string, string | number | null]> = []
    const map: Record<string, string | number | null | undefined> = {
      name: data.name,
      tagline: data.tagline,
      description: data.description,
      category: data.category,
      stage: data.stage,
      location: data.location,
      website: data.website,
      logo_url: data.logoUrl,
      cover_url: data.coverUrl,
      pitch_deck_url: data.pitchDeckUrl,
      founded_year: data.foundedYear,
      team_size: data.teamSize,
      problem: data.problem,
      solution: data.solution,
      market: data.market,
      business_model: data.businessModel,
      traction: data.traction,
      currency: data.currency,
      status: data.status,
    }

    for (const [key, value] of Object.entries(map)) {
      if (value !== undefined) columns.push([key, value])
    }
    if (data.fundingGoal !== undefined) {
      columns.push(['funding_goal_cents', Math.round(data.fundingGoal * 100)])
    }
    if (columns.length === 0) {
      throw new HttpError(400, 'NO_CHANGES', 'No changes were provided.')
    }

    const sets = columns.map(([column]) => `${column} = ?`).join(', ')
    const values = columns.map(([, value]) => value)
    run(`UPDATE startups SET ${sets}, updated_at = ? WHERE id = ?`, [
      ...values,
      nowIso(),
      existing.id,
    ])

    res.json({ startup: toStartupSummary(startupWithOwner(existing.id)) })
  }),
)

startupsRouter.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = authUser(req)
    const existing = getOne<StartupRow>('SELECT * FROM startups WHERE id = ?', [param(req.params.id)])
    if (!existing) throw new HttpError(404, 'STARTUP_NOT_FOUND', 'Startup not found.')
    if (existing.owner_id !== user.id) {
      throw new HttpError(403, 'FORBIDDEN', 'You do not own this startup.')
    }
    run('DELETE FROM startups WHERE id = ?', [existing.id])
    res.json({ ok: true })
  }),
)

startupsRouter.post(
  '/:id/fund',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = authUser(req)
    const data = parseBody(fundSchema, req.body)
    const startup = getOne<StartupRow>('SELECT * FROM startups WHERE id = ?', [param(req.params.id)])
    if (!startup || startup.status !== 'published') {
      throw new HttpError(404, 'STARTUP_NOT_FOUND', 'Startup not found.')
    }
    if (startup.owner_id === user.id) {
      throw new HttpError(400, 'OWN_STARTUP', 'You cannot invest in your own startup.')
    }

    const amountCents = Math.round(data.amount * 100)
    const pledgeId = `fnd_${randomUUID()}`
    const now = nowIso()

    transaction(() => {
      run(
        `INSERT INTO funding (id, startup_id, investor_id, amount_cents, message, status, created_at)
         VALUES (?, ?, ?, ?, ?, 'committed', ?)`,
        [pledgeId, startup.id, user.id, amountCents, data.message || null, now],
      )
      run(
        'UPDATE startups SET funded_cents = funded_cents + ?, updated_at = ? WHERE id = ?',
        [amountCents, now, startup.id],
      )
    })

    const updated = getOne<StartupRow>('SELECT * FROM startups WHERE id = ?', [startup.id])!
    res.status(201).json({
      pledge: {
        id: pledgeId,
        amount: amountCents / 100,
        createdAt: now,
      },
      funded: updated.funded_cents / 100,
      fundingGoal: updated.funding_goal_cents / 100,
      progress: progressPercent(updated.funded_cents, updated.funding_goal_cents),
    })
  }),
)

startupsRouter.post(
  '/:id/help',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = authUser(req)
    const data = parseBody(helpSchema, req.body)
    const startup = getOne<StartupRow>('SELECT * FROM startups WHERE id = ?', [param(req.params.id)])
    if (!startup || startup.status !== 'published') {
      throw new HttpError(404, 'STARTUP_NOT_FOUND', 'Startup not found.')
    }

    const id = `hlp_${randomUUID()}`
    run(
      `INSERT INTO help_requests (id, startup_id, requester_id, kind, message, contact_email, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`,
      [id, startup.id, user.id, data.kind, data.message, data.contactEmail, nowIso()],
    )

    res.status(201).json({
      request: {
        id,
        kind: data.kind,
        status: 'open',
        createdAt: nowIso(),
      },
    })
  }),
)
