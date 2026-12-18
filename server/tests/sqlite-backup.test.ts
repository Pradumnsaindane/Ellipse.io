import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const script = join(root, 'scripts/backup-sqlite.mjs')
const temporaryDirectories: string[] = []

function temporaryDirectory(): string {
  const directory = mkdtempSync(join(tmpdir(), 'ellipse-sqlite-backup-'))
  temporaryDirectories.push(directory)
  return directory
}

function createDatabase(path: string): void {
  const database = new DatabaseSync(path)
  database.exec(`
    CREATE TABLE users (id TEXT PRIMARY KEY);
    CREATE TABLE sessions (id TEXT PRIMARY KEY);
    CREATE TABLE startups (id TEXT PRIMARY KEY);
    CREATE TABLE funding (id TEXT PRIMARY KEY);
    CREATE TABLE help_requests (id TEXT PRIMARY KEY);
    CREATE TABLE notification_outbox (id TEXT PRIMARY KEY, message TEXT);
    INSERT INTO users VALUES ('user-1');
    INSERT INTO sessions VALUES ('session-1');
    INSERT INTO startups VALUES ('startup-1');
    INSERT INTO funding VALUES ('funding-1');
    INSERT INTO help_requests VALUES ('help-1');
    INSERT INTO notification_outbox VALUES ('email-1', 'preserve');
  `)
  database.close()
}

after(() => {
  for (const directory of temporaryDirectories) {
    rmSync(directory, { recursive: true, force: true })
  }
})

test('SQLite backup preserves schema and records and refuses to overwrite a destination', () => {
  const directory = temporaryDirectory()
  const source = join(directory, 'source.db')
  const destination = join(directory, 'backup.db')
  createDatabase(source)

  const result = spawnSync(process.execPath, [script, source, destination], {
    encoding: 'utf8',
  })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /integrity, schema, row counts, and per-table content hashes match/)

  const restored = new DatabaseSync(destination, { readOnly: true })
  assert.equal(
    restored.prepare('SELECT message FROM notification_outbox WHERE id = ?').get('email-1')
      ?.message,
    'preserve',
  )
  assert.equal(
    Object.values(restored.prepare('PRAGMA integrity_check').get() ?? {})[0],
    'ok',
  )
  restored.close()

  const originalDestination = 'do-not-overwrite'
  writeFileSync(destination, originalDestination)
  const duplicate = spawnSync(process.execPath, [script, source, destination], {
    encoding: 'utf8',
  })
  assert.notEqual(duplicate.status, 0)
  assert.equal(duplicate.stdout, '')
  assert.equal(readFileSync(destination, 'utf8'), originalDestination)
})
