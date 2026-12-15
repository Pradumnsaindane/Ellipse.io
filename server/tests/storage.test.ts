import assert from 'node:assert/strict'
import { test } from 'node:test'

/**
 * Config is read once at import time, so all three Supabase values must be
 * present before importing the service. Setting them here (even to fakes)
 * also wins over the developer's real `.env`, keeping tests off the network.
 */
process.env.NODE_ENV = 'test'
process.env.SUPABASE_URL = 'https://example.supabase.co'
process.env.SUPABASE_SECRET_KEY = 'test-secret-key'
process.env.SUPABASE_STORAGE_BUCKET = 'ellipse-test'

const {
  isObjectStorageEnabled,
  objectKey,
  parseLocalFilename,
  parseObjectKey,
} = await import('../services/storage-service.ts')

test('supabase storage activates when URL, secret, and bucket are present', () => {
  assert.equal(isObjectStorageEnabled(), true)
})

test('upload keys are date-prefixed and deterministic', () => {
  assert.equal(
    objectKey('abc.png', new Date('2026-01-02T03:04:05Z')),
    'uploads/2026/01/abc.png',
  )
})

test('stored references parse back to strict generated keys', () => {
  assert.equal(
    parseObjectKey('/api/files/uploads/2026/01/abc-def.png'),
    'uploads/2026/01/abc-def.png',
  )
  assert.equal(parseObjectKey('uploads/2026/01/abc123.pdf'), 'uploads/2026/01/abc123.pdf')
})

test('traversal and foreign paths are rejected', () => {
  for (const bad of [
    '../../etc/passwd',
    '/api/files/../../etc/passwd',
    'uploads/../../etc/passwd',
    'uploads/2026/01/../../secret.png',
    'uploads/2026/01/not-a-uuid.png.exe',
    '/uploads/abc.png',
    '',
  ]) {
    assert.equal(parseObjectKey(bad), null, bad)
  }
})

test('legacy local filenames must be generated UUID names', () => {
  assert.equal(parseLocalFilename('/uploads/abc-def-123.png'), 'abc-def-123.png')
  assert.equal(parseLocalFilename('../../etc/passwd'), null)
  assert.equal(parseLocalFilename('evil.html'), null)
})
