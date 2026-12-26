import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { config } from '../config.ts'
import { getOne, getAll, nowIso, run, transaction, type StartupRow } from '../db.ts'
import { HttpError, slugify } from '../lib.ts'
import { log } from '../logger.ts'
import {
  progressPercent,
  toStartupDetail,
  toStartupSummary,
  type StartupDetail,
  type StartupSummary,
} from '../serialize.ts'
import { fundingReceivedEmail, helpRequestEmail } from './email-templates.ts'
import { queueEmail } from './notification-service.ts'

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

export const listStartupsQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(40).optional(),
  stage: z.string().trim().max(40).optional(),
  sort: z.enum(['newest', 'trending', 'most_funded', 'goal']).default('newest'),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(24).default(9),
})

const nameField = z.string().trim().min(2, 'Enter your startup name.').max(80)
const taglineField = z.string().trim().min(10, 'Add a short tagline.').max(140)
const descriptionField = z
  .string()
  .trim()
  .min(40, 'Describe your startup in at least 40 characters.')
  .max(4000)
const categoryField = z.enum(CATEGORIES, { message: 'Choose a category.' })
const stageField = z.enum(STAGES, { message: 'Choose a stage.' })
const fundingGoalField = z.coerce.number().min(0).max(1_000_000_000)
const currencyField = z.enum(CURRENCIES)
const statusField = z.enum(['draft', 'published'])

/** Create treats an omitted optional string as an explicit null. */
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

/** Update must preserve fields the client did not send. */
const optionalTextUpdate = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => (value === undefined ? undefined : value ? value : null))

const optionalUrlUpdate = z
  .string()
  .trim()
  .max(400)
  .optional()
  .nullable()
  .transform((value) => (value === undefined ? undefined : value ? value : null))
  .refine((value) => value === undefined || value === null || /^https?:\/\//i.test(value), {
    message: 'URLs must start with http:// or https://',
  })

export const startupSchema = z.object({
  name: nameField,
  tagline: taglineField,
  description: descriptionField,
  category: categoryField,
  stage: stageField,
  location: optionalText(120),
  website: optionalUrl,
  logoUrl: optionalUrl,
  coverUrl: optionalUrl,
  pitchDeckUrl: optionalUrl,
  foundedYear: z.coerce.number().int().min(1900).max(2100).optional().nullable(),
  teamSize: z.coerce.number().int().min(1).max(1_000_000).optional().nullable(),
  problem: optionalText(4000),
  solution: optionalText(4000),
  market: optionalText(4000),
  businessModel: optionalText(4000),
  traction: optionalText(4000),
  fundingGoal: fundingGoalField.default(0),
  currency: currencyField.default('USD'),
  status: statusField.default('draft'),
})

/**
 * A dedicated update schema is required: deriving it with `.partial()` would
 * still apply create-time defaults and null transforms, silently resetting a
 * startup's funding goal, currency, and story fields on every PATCH.
 */
export const updateStartupSchema = z.object({
  name: nameField.optional(),
  tagline: taglineField.optional(),
  description: descriptionField.optional(),
  category: categoryField.optional(),
  stage: stageField.optional(),
  location: optionalTextUpdate(120),
  website: optionalUrlUpdate,
  logoUrl: optionalUrlUpdate,
  coverUrl: optionalUrlUpdate,
  pitchDeckUrl: optionalUrlUpdate,
  foundedYear: z.coerce.number().int().min(1900).max(2100).optional().nullable(),
  teamSize: z.coerce.number().int().min(1).max(1_000_000).optional().nullable(),
  problem: optionalTextUpdate(4000),
  solution: optionalTextUpdate(4000),
  market: optionalTextUpdate(4000),
  businessModel: optionalTextUpdate(4000),
  traction: optionalTextUpdate(4000),
  fundingGoal: fundingGoalField.optional(),
  currency: currencyField.optional(),
  status: statusField.optional(),
})

export const fundSchema = z.object({
  amount: z.coerce
    .number()
    .min(10, 'Minimum investment is $10.')
    .max(10_000_000, 'That amount is too large.'),
  message: z.string().trim().max(500).optional().or(z.literal('')),
  turnstileToken: z.string().trim().max(4096).optional(),
})

export const helpSchema = z.object({
  kind: z.enum(['mentorship', 'partnership', 'hiring', 'customers', 'other']),
  message: z.string().trim().min(10, 'Tell the founder how you can help.').max(2000),
  contactEmail: z.string().trim().email('Enter a valid contact email.').max(160),
  turnstileToken: z.string().trim().max(4096).optional(),
})

type StartupWithOwner = StartupRow & Record<string, unknown>

type ListQuery = z.infer<typeof listStartupsQuerySchema>
type StartupInput = z.infer<typeof startupSchema>
type StartupUpdate = z.infer<typeof updateStartupSchema>
type FundInput = z.infer<typeof fundSchema>
type HelpInput = z.infer<typeof helpSchema>

export interface StartupListResult {
  items: StartupSummary[]
  page: number
  limit: number
  total: number
  totalPages: number
  categories: readonly string[]
  stages: readonly string[]
}

async function startupWithOwner(id: string): Promise<StartupWithOwner> {
  const row = await getOne<StartupWithOwner>(
    `SELECT s.*, u.name AS owner_name, u.avatar_url AS owner_avatar,
            u.bio AS owner_bio, u.role AS owner_role
     FROM startups s JOIN users u ON u.id = s.owner_id
     WHERE s.id = ?`,
    [id],
  )
  if (!row) throw new HttpError(404, 'STARTUP_NOT_FOUND', 'Startup not found.')
  return row
}

async function ownerRow(slug: string): Promise<StartupWithOwner> {
  const row = await getOne<StartupWithOwner>(
    `SELECT s.*, u.name AS owner_name, u.avatar_url AS owner_avatar,
            u.bio AS owner_bio, u.role AS owner_role
     FROM startups s JOIN users u ON u.id = s.owner_id
     WHERE s.slug = ?`,
    [slug],
  )
  if (!row) throw new HttpError(404, 'STARTUP_NOT_FOUND', 'Startup not found.')
  return row
}

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name)
  let candidate = base
  let counter = 2
  while (await getOne<{ id: string }>('SELECT id FROM startups WHERE slug = ?', [candidate])) {
    candidate = `${base}-${counter}`
    counter += 1
  }
  return candidate
}

async function requireStartup(id: string): Promise<StartupRow> {
  const row = await getOne<StartupRow>('SELECT * FROM startups WHERE id = ?', [id])
  if (!row) throw new HttpError(404, 'STARTUP_NOT_FOUND', 'Startup not found.')
  return row
}

async function requirePublishedStartup(id: string): Promise<StartupRow> {
  const row = await requireStartup(id)
  if (row.status !== 'published') {
    throw new HttpError(404, 'STARTUP_NOT_FOUND', 'Startup not found.')
  }
  return row
}

/** Powers the Explore page feed, filters, sorting and pagination. */
export async function listStartups(query: ListQuery): Promise<StartupListResult> {
  const where: string[] = ["s.status = 'published'"]
  const params: Array<string | number> = []

  if (query.q) {
    where.push("(s.name LIKE ? ESCAPE '\\' OR s.tagline LIKE ? ESCAPE '\\' OR s.description LIKE ? ESCAPE '\\')")
    const escaped = query.q.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_')
    const like = `%${escaped}%`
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

  const totalRow = await getOne<{ total: number }>(
    `SELECT COUNT(*) AS total FROM startups s WHERE ${whereSql}`,
    params,
  )
  const total = Number(totalRow?.total ?? 0)
  const offset = (query.page - 1) * query.limit

  const rows = await getAll<StartupWithOwner>(
    `SELECT s.*, u.name AS owner_name, u.avatar_url AS owner_avatar,
            u.bio AS owner_bio, u.role AS owner_role
     FROM startups s JOIN users u ON u.id = s.owner_id
     WHERE ${whereSql}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, query.limit, offset],
  )

  return {
    items: rows.map(toStartupSummary),
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
    categories: CATEGORIES,
    stages: STAGES,
  }
}

/** Powers the featured strip and any future recommendation surface. */
export async function featuredStartups(): Promise<StartupSummary[]> {
  const rows = await getAll<StartupWithOwner>(
    `SELECT s.*, u.name AS owner_name, u.avatar_url AS owner_avatar,
            u.bio AS owner_bio, u.role AS owner_role
     FROM startups s JOIN users u ON u.id = s.owner_id
     WHERE s.status = 'published'
     ORDER BY s.funded_cents DESC, s.created_at DESC
     LIMIT 6`,
  )
  return rows.map(toStartupSummary)
}

/** Powers the public startup profile and the owner's edit screen. */
export async function getStartupBySlug(
  slug: string,
  viewerId?: string,
): Promise<{ startup: StartupDetail; isOwner: boolean }> {
  const row = await ownerRow(slug)
  const isOwner = viewerId === row.owner_id
  if (row.status !== 'published' && !isOwner) {
    throw new HttpError(404, 'STARTUP_NOT_FOUND', 'Startup not found.')
  }

  const investorCount = Number(
    (await getOne<{ total: number }>('SELECT COUNT(*) AS total FROM funding WHERE startup_id = ?', [
      row.id,
    ]))?.total ?? 0,
  )
  const helpCount = Number(
    (await getOne<{ total: number }>('SELECT COUNT(*) AS total FROM help_requests WHERE startup_id = ?', [
      row.id,
    ]))?.total ?? 0,
  )
  const recentInvestors = await getAll<{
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

  return {
    startup: toStartupDetail(row, { investorCount, helpCount, recentInvestors }),
    isOwner,
  }
}

/** Powers the Publish page create flow. */
export async function createStartup(ownerId: string, data: StartupInput): Promise<StartupSummary> {
  const id = `stp_${randomUUID()}`
  const now = nowIso()
  await run(
    `INSERT INTO startups (
      id, owner_id, name, slug, tagline, description, category, stage,
      location, website, logo_url, cover_url, pitch_deck_url, founded_year, team_size,
      problem, solution, market, business_model, traction,
      funding_goal_cents, funded_cents, currency, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
    [
      id,
      ownerId,
      data.name,
      await uniqueSlug(data.name),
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
  return toStartupSummary(await startupWithOwner(id))
}

/** Powers the Edit startup page and draft/published state transitions. */
export async function updateStartup(id: string, ownerId: string, data: StartupUpdate): Promise<StartupSummary> {
  const existing = await requireStartup(id)
  if (existing.owner_id !== ownerId) {
    throw new HttpError(403, 'FORBIDDEN', 'You do not own this startup.')
  }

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
  await run(`UPDATE startups SET ${sets}, updated_at = ? WHERE id = ?`, [
    ...columns.map(([, value]) => value),
    nowIso(),
    existing.id,
  ])
  return toStartupSummary(await startupWithOwner(existing.id))
}

/** Removes a startup and cascades its funding/help history. */
export async function deleteStartup(id: string, ownerId: string): Promise<void> {
  const existing = await requireStartup(id)
  if (existing.owner_id !== ownerId) {
    throw new HttpError(403, 'FORBIDDEN', 'You do not own this startup.')
  }
  await run('DELETE FROM startups WHERE id = ?', [existing.id])
}

/** Records a funding commitment and updates the startup total atomically. */
export async function recordFunding(
  startupId: string,
  investorId: string,
  data: FundInput,
): Promise<{
  pledge: { id: string; amount: number; createdAt: string }
  funded: number
  fundingGoal: number
  progress: number
}> {
  const startup = await requirePublishedStartup(startupId)
  if (startup.owner_id === investorId) {
    throw new HttpError(400, 'OWN_STARTUP', 'You cannot invest in your own startup.')
  }

  const amountCents = Math.round(data.amount * 100)
  const pledgeId = `fnd_${randomUUID()}`
  const now = nowIso()

  await transaction(async () => {
    await run(
      `INSERT INTO funding (id, startup_id, investor_id, amount_cents, message, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'committed', ?)`,
      [pledgeId, startup.id, investorId, amountCents, data.message || null, now],
    )
    await run('UPDATE startups SET funded_cents = funded_cents + ?, updated_at = ? WHERE id = ?', [
      amountCents,
      now,
      startup.id,
    ])
  })

  const updated = await requireStartup(startup.id)
  await notifyFunding(startup.id, investorId, amountCents, data.message || null)
  return {
    pledge: { id: pledgeId, amount: amountCents / 100, createdAt: now },
    funded: updated.funded_cents / 100,
    fundingGoal: updated.funding_goal_cents / 100,
    progress: progressPercent(updated.funded_cents, updated.funding_goal_cents),
  }
}

/** Stores a structured offer of help for the founder's dashboard inbox. */
export async function requestHelp(startupId: string, requesterId: string, data: HelpInput) {
  const startup = await requirePublishedStartup(startupId)
  const id = `hlp_${randomUUID()}`
  const now = nowIso()
  await run(
    `INSERT INTO help_requests (id, startup_id, requester_id, kind, message, contact_email, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`,
    [id, startupId, requesterId, data.kind, data.message, data.contactEmail, now],
  )
  await notifyHelp(startup.id, requesterId, data.kind, data.message, data.contactEmail)
  return { id, kind: data.kind, status: 'open', createdAt: now }
}

interface NotificationTarget {
  startup_name: string
  owner_name: string
  owner_email: string
  currency: string
}

async function notificationTarget(startupId: string): Promise<NotificationTarget | undefined> {
  return getOne<NotificationTarget>(
    `SELECT s.name AS startup_name, u.name AS owner_name, u.email AS owner_email, s.currency
     FROM startups s JOIN users u ON u.id = s.owner_id
     WHERE s.id = ?`,
    [startupId],
  )
}

export async function notifyFunding(
  startupId: string,
  investorId: string,
  amountCents: number,
  message: string | null,
): Promise<void> {
  try {
    const target = await notificationTarget(startupId)
    const investor = await getOne<{ name: string }>('SELECT name FROM users WHERE id = ?', [investorId])
    if (!target || !investor) return
    await queueEmail({
      to: target.owner_email,
      ...fundingReceivedEmail({
        founderName: target.owner_name,
        startupName: target.startup_name,
        investorName: investor.name,
        amountCents,
        currency: target.currency,
        message,
        dashboardUrl: `${config.appUrl}/dashboard`,
      }),
    })
  } catch (error) {
    log('warn', 'funding_notification_failed', {
      startupId,
      error: error instanceof Error ? error.message : String(error),
    })
  }
}

async function notifyHelp(
  startupId: string,
  requesterId: string,
  kind: string,
  message: string,
  contactEmail: string,
): Promise<void> {
  try {
    const target = await notificationTarget(startupId)
    const requester = await getOne<{ name: string }>('SELECT name FROM users WHERE id = ?', [requesterId])
    if (!target || !requester) return
    await queueEmail({
      to: target.owner_email,
      ...helpRequestEmail({
        founderName: target.owner_name,
        startupName: target.startup_name,
        requesterName: requester.name,
        kind,
        message,
        contactEmail,
        dashboardUrl: `${config.appUrl}/dashboard`,
      }),
    })
  } catch (error) {
    log('warn', 'help_notification_failed', {
      startupId,
      error: error instanceof Error ? error.message : String(error),
    })
  }
}
