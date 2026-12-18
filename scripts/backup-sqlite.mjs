import { createHash } from 'node:crypto'
import { open, stat } from 'node:fs/promises'
import { isAbsolute, resolve } from 'node:path'
import { DatabaseSync, backup } from 'node:sqlite'

const REQUIRED_TABLES = ['users', 'sessions', 'startups', 'funding', 'help_requests']

function snapshot(database) {
  const integrity = database.prepare('PRAGMA integrity_check').get()
  if (!integrity || Object.values(integrity)[0] !== 'ok') {
    throw new Error('SQLite integrity_check did not return "ok".')
  }

  const schema = database
    .prepare(
      `SELECT type, name, tbl_name, sql
       FROM sqlite_schema
       WHERE name NOT LIKE 'sqlite_%'
       ORDER BY type, name`,
    )
    .all()
  const tables = schema.filter((entry) => entry.type === 'table')
  const tableNames = new Set(tables.map((table) => table.name))
  const missing = REQUIRED_TABLES.filter((name) => !tableNames.has(name))
  if (missing.length > 0) {
    throw new Error(`Database is missing required Ellipse tables: ${missing.join(', ')}.`)
  }

  const tableData = Object.fromEntries(
    tables.map(({ name }) => {
      const quotedName = `"${name.replaceAll('"', '""')}"`
      const digest = createHash('sha256')
      let count = 0
      for (const row of database.prepare(`SELECT * FROM ${quotedName} ORDER BY rowid`).iterate()) {
        const values = Object.entries(row).map(([column, value]) => [
          column,
          value instanceof Uint8Array
            ? Buffer.from(value).toString('base64')
            : typeof value === 'bigint'
              ? String(value)
              : value,
        ])
        digest.update(JSON.stringify(values))
        digest.update('\n')
        count += 1
      }
      return [name, { count: String(count), sha256: digest.digest('hex') }]
    }),
  )

  return { schema, tableData }
}

async function createVerifiedCopy(sourcePath, destinationPath) {
  if (!isAbsolute(sourcePath) || !isAbsolute(destinationPath)) {
    throw new Error('Source and destination paths must both be absolute.')
  }

  const source = resolve(sourcePath)
  const destination = resolve(destinationPath)
  if (source === destination) {
    throw new Error('Source and destination must be different files.')
  }

  const sourceInfo = await stat(source)
  if (!sourceInfo.isFile()) {
    throw new Error('The SQLite source path is not a regular file.')
  }

  const sourceDatabase = new DatabaseSync(source, { readOnly: true })
  try {
    const sourceSnapshot = snapshot(sourceDatabase)

    // Exclusive creation prevents accidental replacement of an existing backup.
    const reservation = await open(destination, 'wx', 0o600)
    await reservation.close()

    await backup(sourceDatabase, destination)

    const destinationDatabase = new DatabaseSync(destination, { readOnly: true })
    try {
      const destinationSnapshot = snapshot(destinationDatabase)
      if (JSON.stringify(destinationSnapshot) !== JSON.stringify(sourceSnapshot)) {
        throw new Error('Backup verification failed: schema or table row counts differ.')
      }
    } finally {
      destinationDatabase.close()
    }
  } finally {
    sourceDatabase.close()
  }
}

async function main() {
  const [, , sourcePath, destinationPath, ...extra] = process.argv
  if (!sourcePath || !destinationPath || extra.length > 0) {
    throw new Error('Usage: node scripts/backup-sqlite.mjs ABSOLUTE_SOURCE ABSOLUTE_NEW_DESTINATION')
  }

  await createVerifiedCopy(sourcePath, destinationPath)
  console.log(
    'Verified SQLite copy: integrity, schema, row counts, and per-table content hashes match.',
  )
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
