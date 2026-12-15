import assert from 'node:assert/strict'
import { test } from 'node:test'

process.env.NODE_ENV = 'test'

const { scrubMonitoringEvent } = await import('../monitoring.ts')

test('monitoring events omit IPs and request payloads but preserve diagnostic fields', () => {
  const event: Parameters<typeof scrubMonitoringEvent>[0] = {
    type: undefined,
    user: { id: 'user-123', ip_address: '198.51.100.10' },
    request: {
      url: 'https://ellipse.io/api/dashboard',
      method: 'GET',
      env: { REMOTE_ADDR: '198.51.100.10' },
      cookies: { session: 'session-value' },
      headers: { authorization: 'Bearer token-value' },
      data: { password: 'password-value' },
      query_string: 'token=token-value',
    },
    extra: { requestId: 'request-123' },
  }

  const sanitized = scrubMonitoringEvent(event)

  assert.equal(sanitized.user?.id, 'user-123')
  assert.equal(sanitized.user?.ip_address, undefined)
  assert.deepEqual(sanitized.request, {
    url: 'https://ellipse.io/api/dashboard',
    method: 'GET',
  })
  assert.deepEqual(sanitized.extra, { requestId: 'request-123' })
})
