import { getAll, getOne, type FundingRow, type HelpRow, type StartupRow } from '../db.ts'
import {
  toFundingDto,
  toHelpDto,
  toStartupSummary,
  type FundingDto,
  type HelpDto,
  type StartupSummary,
} from '../serialize.ts'

export interface DashboardStartup extends StartupSummary {
  investorCount: number
  helpCount: number
}

export interface DashboardData {
  stats: {
    totalRaised: number
    totalBackers: number
    activeStartups: number
    openHelp: number
  }
  startups: DashboardStartup[]
  receivedFunding: FundingDto[]
  helpRequests: HelpDto[]
  investments: FundingDto[]
}

type StartupWithCounts = StartupRow &
  Record<string, unknown> & { investor_count: number; help_count: number }

type FundingWithNames = FundingRow & {
  startup_name: string
  startup_slug: string
  investor_name: string
}

type HelpWithNames = HelpRow & {
  startup_name: string
  startup_slug: string
  requester_name: string
  requester_email: string
}

/** Aggregates every widget on the Dashboard page in one authenticated read. */
export async function getDashboard(userId: string): Promise<DashboardData> {
  const startupRows = await getAll<StartupWithCounts>(
    `SELECT s.*, u.name AS owner_name, u.avatar_url AS owner_avatar,
            u.bio AS owner_bio, u.role AS owner_role,
            (SELECT COUNT(*) FROM funding f WHERE f.startup_id = s.id) AS investor_count,
            (SELECT COUNT(*) FROM help_requests h WHERE h.startup_id = s.id) AS help_count
     FROM startups s JOIN users u ON u.id = s.owner_id
     WHERE s.owner_id = ?
     ORDER BY s.created_at DESC`,
    [userId],
  )

  const startups: DashboardStartup[] = startupRows.map((row) => ({
    ...toStartupSummary(row),
    investorCount: Number(row.investor_count),
    helpCount: Number(row.help_count),
  }))

  const receivedFundingRows = await getAll<FundingWithNames>(
    `SELECT f.*, s.name AS startup_name, s.slug AS startup_slug, u.name AS investor_name
     FROM funding f
     JOIN startups s ON s.id = f.startup_id
     JOIN users u ON u.id = f.investor_id
     WHERE s.owner_id = ?
     ORDER BY f.created_at DESC
     LIMIT 20`,
    [userId],
  )

  const helpRows = await getAll<HelpWithNames>(
    `SELECT h.*, s.name AS startup_name, s.slug AS startup_slug,
            u.name AS requester_name, u.email AS requester_email
     FROM help_requests h
     JOIN startups s ON s.id = h.startup_id
     JOIN users u ON u.id = h.requester_id
     WHERE s.owner_id = ?
     ORDER BY h.created_at DESC
     LIMIT 30`,
    [userId],
  )

  const investmentRows = await getAll<FundingWithNames>(
    `SELECT f.*, s.name AS startup_name, s.slug AS startup_slug, u.name AS investor_name
     FROM funding f
     JOIN startups s ON s.id = f.startup_id
     JOIN users u ON u.id = f.investor_id
     WHERE f.investor_id = ?
     ORDER BY f.created_at DESC
     LIMIT 20`,
    [userId],
  )

  const statsRow = await getOne<{
    total_raised: number | null
    total_backers: number | null
    active_startups: number | null
    open_help: number | null
  }>(
    `SELECT
      (SELECT COALESCE(SUM(f.amount_cents), 0) FROM funding f
        JOIN startups s ON s.id = f.startup_id WHERE s.owner_id = ?) AS total_raised,
      (SELECT COUNT(DISTINCT f.investor_id) FROM funding f
        JOIN startups s ON s.id = f.startup_id WHERE s.owner_id = ?) AS total_backers,
      (SELECT COUNT(*) FROM startups s WHERE s.owner_id = ? AND s.status = 'published') AS active_startups,
      (SELECT COUNT(*) FROM help_requests h
        JOIN startups s ON s.id = h.startup_id
        WHERE s.owner_id = ? AND h.status = 'open') AS open_help`,
    [userId, userId, userId, userId],
  )

  return {
    stats: {
      totalRaised: Number(statsRow?.total_raised ?? 0) / 100,
      totalBackers: Number(statsRow?.total_backers ?? 0),
      activeStartups: Number(statsRow?.active_startups ?? 0),
      openHelp: Number(statsRow?.open_help ?? 0),
    },
    startups,
    receivedFunding: receivedFundingRows.map(toFundingDto),
    helpRequests: helpRows.map(toHelpDto),
    investments: investmentRows.map(toFundingDto),
  }
}
