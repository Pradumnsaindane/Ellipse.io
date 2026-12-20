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

/**
 * AuthProvider registers this so an expired or revoked session resets the app
 * immediately instead of leaving stale signed-in UI behind.
 */
let unauthorizedHandler: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

const REQUEST_TIMEOUT_MS = 20_000
const CREDENTIAL_PATHS = new Set(['/auth/login', '/auth/register'])

function uploadRequest<T>(
  path: string,
  body: FormData,
  options: { signal?: AbortSignal; onProgress?: (fraction: number) => void },
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    let settled = false
    const cleanup = () => options.signal?.removeEventListener('abort', abort)
    const finish = (action: 'resolve' | 'reject', value: unknown) => {
      if (settled) return
      settled = true
      cleanup()
      if (action === 'resolve') resolve(value as T)
      else reject(value)
    }
    const abort = () => xhr.abort()

    if (options.signal?.aborted) {
      reject(new ApiError(0, 'REQUEST_ABORTED', 'Upload cancelled.'))
      return
    }

    options.signal?.addEventListener('abort', abort, { once: true })
    xhr.open('POST', `/api${path}`)
    xhr.withCredentials = true
    xhr.timeout = REQUEST_TIMEOUT_MS
    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) options.onProgress?.(event.loaded / event.total)
    })
    xhr.addEventListener('load', () => {
      const isJson = xhr.getResponseHeader('content-type')?.includes('application/json')
      let payload: unknown = null
      if (isJson) {
        try {
          payload = JSON.parse(xhr.responseText)
        } catch {
          payload = null
        }
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        const body = payload as ApiErrorBody | null
        const error = new ApiError(
          xhr.status,
          body?.error?.code ?? 'REQUEST_FAILED',
          body?.error?.message ?? 'Something went wrong. Please try again.',
          body?.error?.details,
        )
        if (xhr.status >= 500) captureException(error)
        if (xhr.status === 401) unauthorizedHandler?.()
        finish('reject', error)
        return
      }
      finish('resolve', payload)
    })
    xhr.addEventListener('error', () => {
      finish('reject', new ApiError(0, 'NETWORK_ERROR', 'Could not upload the file. Check your connection.'))
    })
    xhr.addEventListener('timeout', () => {
      finish(
        'reject',
        new ApiError(0, 'REQUEST_TIMEOUT', 'The request timed out. Check your connection and try again.'),
      )
    })
    xhr.addEventListener('abort', () => {
      finish('reject', new ApiError(0, 'REQUEST_ABORTED', 'Upload cancelled.'))
    })
    xhr.send(body)
  })
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout

  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      credentials: 'include',
      ...init,
      headers,
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      throw new ApiError(
        0,
        'REQUEST_TIMEOUT',
        'The request timed out. Check your connection and try again.',
      )
    }
    throw error
  }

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
    if (response.status === 401 && !CREDENTIAL_PATHS.has(path)) {
      unauthorizedHandler?.()
    }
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

/** Generate once per form/modal so retrying the same action reuses the key. */
export function createIdempotencyKey(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `key-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

function idempotencyHeader(key?: string): Record<string, string> {
  return { 'Idempotency-Key': key ?? createIdempotencyKey() }
}

export const api = {
  me: () =>
    request<{ user: User | null; demoMode: boolean; emailVerificationRequired: boolean }>(
      '/auth/me',
    ),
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
  verifyEmail: (token: string) =>
    request<{ ok: boolean }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  resendVerification: () =>
    request<{ ok: boolean }>('/auth/resend-verification', { method: 'POST' }),
  forgotPassword: (email: string, turnstileToken?: string) =>
    request<{ ok: boolean }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email, turnstileToken }),
    }),
  resetPassword: (token: string, password: string) =>
    request<{ ok: boolean }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    }),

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
  fundStartup: (
    id: string,
    amount: number,
    message: string,
    turnstileToken?: string,
    idempotencyKey?: string,
  ) =>
    request<{
      pledge: { id: string; amount: number; createdAt: string }
      // Present only on the Stripe path: send the browser to hosted checkout.
      // The pledge is credited by webhook, not by this response.
      checkoutUrl?: string
      provider?: 'manual' | 'stripe'
      funded?: number
      fundingGoal?: number
      progress?: number
    }>(`/startups/${id}/fund`, {
      method: 'POST',
      headers: idempotencyHeader(idempotencyKey),
      body: JSON.stringify({ amount, message, turnstileToken }),
    }),
  requestHelp: (
    id: string,
    input: { kind: string; message: string; contactEmail: string; turnstileToken?: string },
    idempotencyKey?: string,
  ) =>
    request<{ request: { id: string; kind: string; status: string; createdAt: string } }>(
      `/startups/${id}/help`,
      {
        method: 'POST',
        headers: idempotencyHeader(idempotencyKey),
        body: JSON.stringify(input),
      },
    ),

  dashboard: () => request<DashboardData>('/dashboard'),

  upload: (
    file: File,
    options: { signal?: AbortSignal; onProgress?: (fraction: number) => void } = {},
  ) => {
    const body = new FormData()
    body.append('file', file)
    return uploadRequest<{ file: UploadResult }>('/uploads', body, options).then((result) => result.file)
  },
}

export type { Funding, HelpRequest }
