import { Router } from 'express'
import { authUser, requireAuth } from '../auth.ts'
import { getAll, getOne, type FundingRow, type HelpRow, type StartupRow } from '../db.ts'
import { asyncHandler } from '../lib.ts'
import {
  toFundingDto,
  toHelpDto,
  toStartupSummary,
  type StartupSummary,
} from '../serialize.ts'

export const dashboardRouter = Router()

interface DashboardStartup extends StartupSummary {
  investorCount: number
  helpCount: number
}

dashboardRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = authUser(req)

    const startupRows = getAll<
      StartupRow & Record<string, unknown> & { investor_count: number; help_count: number }
    >(
      `SELECT s.*, u.name AS owner_name, u.avatar_url AS owner_avatar,
              u.bio AS owner_bio, u.role AS owner_role,
              (SELECT COUNT(*) FROM funding f WHERE f.startup_id = s.id) AS investor_count,
              (SELECT COUNT(*) FROM help_requests h WHERE h.startup_id = s.id) AS help_count
       FROM startups s JOIN users u ON u.id = s.owner_id
       WHERE s.owner_id = ?
       ORDER BY s.created_at DESC`,
      [user.id],
    )

    const startups: DashboardStartup[] = startupRows.map((row) => ({
      ...toStartupSummary(row),
      investorCount: Number(row.investor_count),
      helpCount: Number(row.help_count),
    }))

    const receivedFundingRows = getAll<
      FundingRow & { startup_name: string; startup_slug: string; investor_name: string }
    >(
      `SELECT f.*, s.name AS startup_name, s.slug AS startup_slug, u.name AS investor_name
       FROM funding f
       JOIN startups s ON s.id = f.startup_id
       JOIN users u ON u.id = f.investor_id
       WHERE s.owner_id = ?
       ORDER BY f.created_at DESC
       LIMIT 20`,
      [user.id],
    )

    const helpRows = getAll<
      HelpRow & {
        startup_name: string
        startup_slug: string
        requester_name: string
        requester_email: string
      }
    >(
      `SELECT h.*, s.name AS startup_name, s.slug AS startup_slug,
              u.name AS requester_name, u.email AS requester_email
       FROM help_requests h
       JOIN startups s ON s.id = h.startup_id
       JOIN users u ON u.id = h.requester_id
       WHERE s.owner_id = ?
       ORDER BY h.created_at DESC
       LIMIT 30`,
      [user.id],
    )

    const investmentRows = getAll<
      FundingRow & { startup_name: string; startup_slug: string; investor_name: string }
    >(
      `SELECT f.*, s.name AS startup_name, s.slug AS startup_slug, u.name AS investor_name
       FROM funding f
       JOIN startups s ON s.id = f.startup_id
       JOIN users u ON u.id = f.investor_id
       WHERE f.investor_id = ?
       ORDER BY f.created_at DESC
       LIMIT 20`,
      [user.id],
    )

    const statsRow = getOne<{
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
      [user.id, user.id, user.id, user.id],
    )

    res.json({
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
    })
  }),
)
