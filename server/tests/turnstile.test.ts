import assert from 'node:assert/strict'
import { test } from 'node:test'

/**
 * Config is read once at import time, so this file sets the Turnstile secret
 * before importing the service. No network call is made: the missing-token
 * branch must reject before contacting Cloudflare.
 */
process.env.NODE_ENV = 'test'
process.env.TURNSTILE_SECRET_KEY = '1x000000000000000000000000000000AA'

const { isTurnstileEnabled, verifyTurnstile } = await import(
  '../services/turnstile-service.ts'
)

test('turnstile requires a token when a secret is configured', async () => {
  assert.equal(isTurnstileEnabled(), true)
  await assert.rejects(
    () => verifyTurnstile(undefined),
    (error: unknown) => {
      assert.equal((error as { code?: string }).code, 'CAPTCHA_REQUIRED')
      return true
    },
  )
})
