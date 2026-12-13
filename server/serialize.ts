import type { AuthUser } from './auth.ts'
import type { FundingRow, HelpRow, StartupRow, UserRow } from './db.ts'

export interface PublicUser {
  id: string
  name: string
  avatarUrl: string | null
  bio: string | null
  role: string
}

export function toPublicUser(row: Pick<UserRow, 'id' | 'name' | 'avatar_url' | 'bio' | 'role'>): PublicUser {
  return {
    id: row.id,
    name: row.name,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    role: row.role,
  }
}

export function progressPercent(fundedCents: number, goalCents: number): number {
  if (goalCents <= 0) return 0
  return Math.min(100, Math.round((fundedCents / goalCents) * 100))
}

export interface StartupSummary {
  id: string
  name: string
  slug: string
  tagline: string
  description: string
  category: string
  stage: string
  location: string | null
  logoUrl: string | null
  coverUrl: string | null
  fundingGoal: number
  funded: number
  currency: string
  progress: number
  status: string
  owner: PublicUser | null
  createdAt: string
}

type StartupWithOwner = StartupRow & {
  owner_name?: string | null
  owner_avatar?: string | null
  owner_bio?: string | null
  owner_role?: string | null
}

function ownerFromRow(row: StartupWithOwner): PublicUser | null {
  if (!row.owner_name) return null
  return {
    id: row.owner_id,
    name: row.owner_name,
    avatarUrl: row.owner_avatar ?? null,
    bio: row.owner_bio ?? null,
    role: row.owner_role ?? 'founder',
  }
}

export function toStartupSummary(row: StartupWithOwner): StartupSummary {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    tagline: row.tagline,
    description: row.description,
    category: row.category,
    stage: row.stage,
    location: row.location,
    logoUrl: row.logo_url,
    coverUrl: row.cover_url,
    fundingGoal: row.funding_goal_cents / 100,
    funded: row.funded_cents / 100,
    currency: row.currency,
    progress: progressPercent(row.funded_cents, row.funding_goal_cents),
    status: row.status,
    owner: ownerFromRow(row),
    createdAt: row.created_at,
  }
}

export interface StartupDetail extends StartupSummary {
  website: string | null
  pitchDeckUrl: string | null
  foundedYear: number | null
  teamSize: number | null
  problem: string | null
  solution: string | null
  market: string | null
  businessModel: string | null
  traction: string | null
  updatedAt: string
  investorCount: number
  helpCount: number
  recentInvestors: Array<{
    id: string
    name: string
    avatarUrl: string | null
    amount: number
    message: string | null
    createdAt: string
  }>
}

export function toStartupDetail(
  row: StartupWithOwner,
  extras: {
    investorCount: number
    helpCount: number
    recentInvestors: Array<Pick<FundingRow, 'id' | 'amount_cents' | 'message' | 'created_at'> & {
      investor_name: string
      investor_avatar: string | null
    }>
  },
): StartupDetail {
  return {
    ...toStartupSummary(row),
    website: row.website,
    pitchDeckUrl: row.pitch_deck_url,
    foundedYear: row.founded_year,
    teamSize: row.team_size,
    problem: row.problem,
    solution: row.solution,
    market: row.market,
    businessModel: row.business_model,
    traction: row.traction,
    updatedAt: row.updated_at,
    investorCount: extras.investorCount,
    helpCount: extras.helpCount,
    recentInvestors: extras.recentInvestors.map((item) => ({
      id: item.id,
      name: item.investor_name,
      avatarUrl: item.investor_avatar,
      amount: item.amount_cents / 100,
      message: item.message,
      createdAt: item.created_at,
    })),
  }
}

export interface FundingDto {
  id: string
  startupId: string
  startupName: string
  startupSlug: string
  investorName: string
  amount: number
  message: string | null
  createdAt: string
}

export function toFundingDto(
  row: FundingRow & {
    startup_name?: string
    startup_slug?: string
    investor_name?: string
  },
): FundingDto {
  return {
    id: row.id,
    startupId: row.startup_id,
    startupName: row.startup_name ?? '',
    startupSlug: row.startup_slug ?? '',
    investorName: row.investor_name ?? '',
    amount: row.amount_cents / 100,
    message: row.message,
    createdAt: row.created_at,
  }
}

export interface HelpDto {
  id: string
  startupId: string
  startupName: string
  startupSlug: string
  requesterName: string
  requesterEmail: string
  kind: string
  message: string
  contactEmail: string
  status: string
  createdAt: string
}

export function toHelpDto(
  row: HelpRow & {
    startup_name?: string
    startup_slug?: string
    requester_name?: string
    requester_email?: string
  },
): HelpDto {
  return {
    id: row.id,
    startupId: row.startup_id,
    startupName: row.startup_name ?? '',
    startupSlug: row.startup_slug ?? '',
    requesterName: row.requester_name ?? '',
    requesterEmail: row.requester_email ?? '',
    kind: row.kind,
    message: row.message,
    contactEmail: row.contact_email,
    status: row.status,
    createdAt: row.created_at,
  }
}

export type { AuthUser }
