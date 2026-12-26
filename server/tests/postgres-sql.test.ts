import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toPostgresSql } from '../sql.ts'

test('translates only unquoted SQLite placeholders in positional order', () => {
  assert.equal(
    toPostgresSql("SELECT ?, '?' AS single_quote, \"?\" AS identifier, ? -- ? ignored\n/* ? ignored */"),
    "SELECT $1, '?' AS single_quote, \"?\" AS identifier, $2 -- ? ignored\n/* ? ignored */",
  )
})

test('translates SQLite insert ignore to PostgreSQL conflict handling', () => {
  assert.equal(
    toPostgresSql('INSERT OR IGNORE INTO schema_migrations (id) VALUES (?)'),
    'INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT DO NOTHING',
  )
})
