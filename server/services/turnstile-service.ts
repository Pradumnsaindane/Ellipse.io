import { config } from '../config.ts'
import { HttpError } from '../lib.ts'
import { log } from '../logger.ts'

interface SiteVerifyResponse {
  success: boolean
  hostname?: string
  action?: string
  'error-codes'?: string[]
}

export function isTurnstileEnabled(): boolean {
  return Boolean(config.turnstile.secretKey)
}

/**
 * Verifies a Cloudflare Turnstile token. When no secret is configured the check
 * is a no-op, which keeps local development and the integration tests usable.
 * A provider outage fails closed with 503 rather than letting traffic through.
 * Tokens are single-use: Cloudflare rejects replays, and a successful
 * verification here is always followed by the protected action exactly once
 * per form submission (the frontend remounts the widget after each attempt).
 */
export async function verifyTurnstile(
  token: string | undefined,
  ip?: string,
  expectedAction?: string,
): Promise<void> {
  const secret = config.turnstile.secretKey
  if (!secret) return

  if (!token) {
    throw new HttpError(400, 'CAPTCHA_REQUIRED', 'Complete the verification challenge.')
  }

  const body = new URLSearchParams({ secret, response: token })
  if (ip) body.set('remoteip', ip)

  let response: globalThis.Response
  try {
    response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(5_000),
    })
  } catch (error) {
    log('warn', 'turnstile_unreachable', {
      error: error instanceof Error ? error.message : String(error),
    })
    throw new HttpError(
      503,
      'CAPTCHA_UNAVAILABLE',
      'Verification is temporarily unavailable. Please try again.',
    )
  }

  if (!response.ok) {
    log('warn', 'turnstile_http_error', { status: response.status })
    throw new HttpError(
      503,
      'CAPTCHA_UNAVAILABLE',
      'Verification is temporarily unavailable. Please try again.',
    )
  }

  let result: SiteVerifyResponse
  try {
    result = (await response.json()) as SiteVerifyResponse
  } catch {
    log('warn', 'turnstile_invalid_response')
    throw new HttpError(
      503,
      'CAPTCHA_UNAVAILABLE',
      'Verification is temporarily unavailable. Please try again.',
    )
  }

  if (!result.success) {
    log('info', 'turnstile_rejected', { codes: result['error-codes'] ?? [] })
    throw new HttpError(400, 'CAPTCHA_FAILED', 'Verification failed. Please try again.')
  }

  const allowedHostnames = config.turnstile.allowedHostnames
  if (allowedHostnames.length > 0) {
    const hostname = (result.hostname ?? '').toLowerCase()
    if (!allowedHostnames.includes(hostname)) {
      log('warn', 'turnstile_hostname_rejected', { hostname })
      throw new HttpError(400, 'CAPTCHA_FAILED', 'Verification failed. Please try again.')
    }
  }

  if (expectedAction && result.action !== expectedAction) {
    log('warn', 'turnstile_action_rejected', { action: result.action ?? null })
    throw new HttpError(400, 'CAPTCHA_FAILED', 'Verification failed. Please try again.')
  }
}
