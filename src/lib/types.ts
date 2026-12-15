export interface User {
  id: string
  name: string
  email: string
  avatarUrl: string | null
  bio: string | null
  role: string
  createdAt: string
  emailVerified: boolean
}

export interface PublicUser {
  id: string
  name: string
  avatarUrl: string | null
  bio: string | null
  role: string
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
  status: 'draft' | 'published'
  owner: PublicUser | null
  createdAt: string
}

export interface RecentInvestor {
  id: string
  name: string
  avatarUrl: string | null
  amount: number
  message: string | null
  createdAt: string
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
  recentInvestors: RecentInvestor[]
}

export interface StartupInput {
  name: string
  tagline: string
  description: string
  category: string
  stage: string
  location?: string | null
  website?: string | null
  logoUrl?: string | null
  coverUrl?: string | null
  pitchDeckUrl?: string | null
  foundedYear?: number | null
  teamSize?: number | null
  problem?: string | null
  solution?: string | null
  market?: string | null
  businessModel?: string | null
  traction?: string | null
  fundingGoal: number
  currency: string
  status: 'draft' | 'published'
}

export interface PaginatedStartups {
  items: StartupSummary[]
  page: number
  limit: number
  total: number
  totalPages: number
  categories: string[]
  stages: string[]
}

export interface Funding {
  id: string
  startupId: string
  startupName: string
  startupSlug: string
  investorName: string
  amount: number
  message: string | null
  createdAt: string
}

export interface HelpRequest {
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
  receivedFunding: Funding[]
  helpRequests: HelpRequest[]
  investments: Funding[]
}

export interface UploadResult {
  url: string
  name: string
  size: number
  type: string
}
