import assert from 'node:assert/strict'
import { test } from 'node:test'

process.env.NODE_ENV = 'test'
process.env.S3_ENDPOINT = 'https://example.r2.cloudflarestorage.com'
process.env.S3_BUCKET = 'ellipse-test'
process.env.S3_ACCESS_KEY_ID = 'test-key'
process.env.S3_SECRET_ACCESS_KEY = 'test-secret'
process.env.CDN_BASE_URL = 'https://cdn.test/'

const { isObjectStorageEnabled, objectKey } = await import('../services/storage-service.ts')

test('object storage activates only when every value is present', () => {
  assert.equal(isObjectStorageEnabled(), true)
})

test('upload keys are date-prefixed and deterministic', () => {
  assert.equal(
    objectKey('abc.png', new Date('2026-01-02T03:04:05Z')),
    'uploads/2026/01/abc.png',
  )
})
