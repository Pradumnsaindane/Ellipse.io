import type {
  DashboardData,
  Funding,
  HelpRequest,
  PaginatedStartups,
  StartupDetail,
  StartupInput,
  StartupSummary,
  UploadResult,
  User,
} from './types'
import { captureException } from './monitoring'

export class ApiError extends Error {
  status: number
  code: string
  details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

interface ApiErrorBody {
  error?: {
    code?: string
    message?: string
    details?: unknown
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    ...init,
    headers,
  })

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const payload = isJson ? ((await response.json()) as T | ApiErrorBody) : null

  if (!response.ok) {
    const body = payload as ApiErrorBody | null
    const error = new ApiError(
      response.status,
      body?.error?.code ?? 'REQUEST_FAILED',
      body?.error?.message ?? 'Something went wrong. Please try again.',
      body?.error?.details,
    )
    if (response.status >= 500) captureException(error)
    throw error
  }

  return payload as T
}

export interface ListStartupParams {
  q?: string
  category?: string
  stage?: string
  sort?: 'newest' | 'trending' | 'most_funded' | 'goal'
  page?: number
  limit?: number
}

/** Generated per money/message write so a network retry cannot duplicate it. */
function idempotencyHeader(): Record<string, string> {
  const key =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `key-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
  return { 'Idempotency-Key': key }
}

export const api = {
  me: () => request<{ user: User | null; demoMode: boolean }>('/auth/me'),
  login: (email: string, password: string, turnstileToken?: string) =>
    request<{ user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, turnstileToken }),
    }),
  register: (name: string, email: string, password: string, turnstileToken?: string) =>
    request<{ user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, turnstileToken }),
    }),
  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),

  listStartups: (params: ListStartupParams = {}) => {
    const search = new URLSearchParams()
    if (params.q) search.set('q', params.q)
    if (params.category && params.category !== 'All') search.set('category', params.category)
    if (params.stage && params.stage !== 'All') search.set('stage', params.stage)
    if (params.sort) search.set('sort', params.sort)
    if (params.page) search.set('page', String(params.page))
    if (params.limit) search.set('limit', String(params.limit))
    const query = search.toString()
    return request<PaginatedStartups>(`/startups${query ? `?${query}` : ''}`)
  },
  featuredStartups: () => request<{ items: StartupSummary[] }>('/startups/featured'),
  getStartup: (slug: string) =>
    request<{ startup: StartupDetail; isOwner: boolean }>(`/startups/${slug}`),
  createStartup: (input: StartupInput) =>
    request<{ startup: StartupSummary }>('/startups', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  updateStartup: (id: string, input: Partial<StartupInput>) =>
    request<{ startup: StartupSummary }>(`/startups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  deleteStartup: (id: string) =>
    request<{ ok: boolean }>(`/startups/${id}`, { method: 'DELETE' }),
  fundStartup: (id: string, amount: number, message: string, turnstileToken?: string) =>
    request<{
      pledge: { id: string; amount: number; createdAt: string }
      funded: number
      fundingGoal: number
      progress: number
    }>(`/startups/${id}/fund`, {
      method: 'POST',
      headers: idempotencyHeader(),
      body: JSON.stringify({ amount, message, turnstileToken }),
    }),
  requestHelp: (
    id: string,
    input: { kind: string; message: string; contactEmail: string; turnstileToken?: string },
  ) =>
    request<{ request: { id: string; kind: string; status: string; createdAt: string } }>(
      `/startups/${id}/help`,
      {
        method: 'POST',
        headers: idempotencyHeader(),
        body: JSON.stringify(input),
      },
    ),

  dashboard: () => request<DashboardData>('/dashboard'),

  upload: (file: File) => {
    const body = new FormData()
    body.append('file', file)
    return request<{ file: UploadResult }>('/uploads', { method: 'POST', body }).then(
      (result) => result.file,
    )
  },
}

export type { Funding, HelpRequest }
