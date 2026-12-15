import assert from 'node:assert/strict'
import { test } from 'node:test'

/**
 * Config is read once at import time, so this file sets the Turnstile secret
 * and hostname allowlist before importing the service. Siteverify calls are
 * stubbed: no network traffic leaves the test process.
 */
process.env.NODE_ENV = 'test'
process.env.TURNSTILE_SECRET_KEY = '1x000000000000000000000000000000AA'
process.env.TURNSTILE_ALLOWED_HOSTNAMES = 'localhost'

const { isTurnstileEnabled, verifyTurnstile } = await import(
  '../services/turnstile-service.ts'
)

const realFetch = globalThis.fetch

function stubFetch(impl: () => Promise<Response>): void {
  globalThis.fetch = impl as typeof fetch
}

function siteverifyResponse(body: object): Promise<Response> {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }),
  )
}

function errorCode(error: unknown): string {
  return (error as { code?: string }).code ?? ''
}

test('turnstile requires a token when a secret is configured', async () => {
  assert.equal(isTurnstileEnabled(), true)
  await assert.rejects(
    () => verifyTurnstile(undefined),
    (error: unknown) => errorCode(error) === 'CAPTCHA_REQUIRED',
  )
})

test('a token from an unapproved hostname is rejected', async () => {
  stubFetch(() => siteverifyResponse({ success: true, hostname: 'evil.example' }))
  try {
    await assert.rejects(
      () => verifyTurnstile('token-123'),
      (error: unknown) => errorCode(error) === 'CAPTCHA_FAILED',
    )
  } finally {
    globalThis.fetch = realFetch
  }
})

test('a token from an approved hostname passes', async () => {
  stubFetch(() => siteverifyResponse({ success: true, hostname: 'localhost' }))
  try {
    await verifyTurnstile('token-123', '127.0.0.1')
  } finally {
    globalThis.fetch = realFetch
  }
})

test('a provider outage fails closed with 503', async () => {
  stubFetch(() => Promise.reject(new Error('network down')))
  try {
    await assert.rejects(
      () => verifyTurnstile('token-123'),
      (error: unknown) =>
        errorCode(error) === 'CAPTCHA_UNAVAILABLE' &&
        (error as { status?: number }).status === 503,
    )
  } finally {
    globalThis.fetch = realFetch
  }
})
