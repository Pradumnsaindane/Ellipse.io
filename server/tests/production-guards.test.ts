import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const databasePath = join(tmpdir(), `ellipse-guards-${randomUUID()}.db`)

function runProduction(extraEnv: Record<string, string>) {
  return spawnSync(process.execPath, ['server/index.ts'], {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      APP_ORIGIN: 'https://ellipse.example',
      DATABASE_PATH: databasePath,
      LOG_LEVEL: 'error',
      ...extraEnv,
    },
    encoding: 'utf8',
    timeout: 20_000,
  })
}

test('production refuses the shared-account demo mode', () => {
  const result = runProduction({ DEMO_MODE: 'true', SEED_DEMO_DATA: 'false' })
  assert.ifError(result.error)
  assert.notEqual(result.status, 0)
  assert.match(String(result.stderr), /DEMO_MODE=true is not allowed in production/)
})

test('production refuses seeding known-password accounts', () => {
  const result = runProduction({ DEMO_MODE: 'false', SEED_DEMO_DATA: 'true' })
  assert.ifError(result.error)
  assert.notEqual(result.status, 0)
  assert.match(String(result.stderr), /SEED_DEMO_DATA=true is not allowed in production/)
  rmSync(databasePath, { force: true })
})
