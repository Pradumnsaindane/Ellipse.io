import './instrument.ts'
import { purgeExpiredSessions } from './auth.ts'
import { createApp } from './app.ts'
import { config } from './config.ts'
import { db } from './db.ts'
import { closePostgresDb } from './postgres-db.ts'
import { log } from './logger.ts'
import { captureException, flushMonitoring } from './monitoring.ts'
import { seedIfEmpty } from './seed.ts'
import { purgeExpiredAuthTokens } from './services/auth-service.ts'
import { runMaintenance } from './services/maintenance-service.ts'
import { startOutboxWorker } from './services/notification-service.ts'

const app = await createApp()

log('info', 'security_config', {
  allowedOrigins: config.allowedOrigins,
  trustProxy: config.trustProxy,
  authMode: config.demoMode ? 'demo' : 'accounts',
  database: config.databaseDriver,
})

if (config.seedDemoData && (await seedIfEmpty())) {
  log('info', 'demo_data_seeded')
}

const purgedSessions = await purgeExpiredSessions()
if (purgedSessions > 0) {
  log('info', 'expired_sessions_purged', { count: purgedSessions })
}
const purgedTokens = await purgeExpiredAuthTokens()
if (purgedTokens > 0) {
  log('info', 'expired_auth_tokens_purged', { count: purgedTokens })
}

const server = app.listen(config.port, config.host, () => {
  log('info', 'server_started', {
    url: `http://${config.host}:${config.port}`,
    environment: config.env,
    version: config.version,
  })
})

server.keepAliveTimeout = 65_000
server.headersTimeout = 66_000

const maintenance = setInterval(
  async () => {
    try {
      const removed = await purgeExpiredSessions()
      if (removed > 0) {
        log('info', 'expired_sessions_purged', { count: removed })
      }
      const expiredTokens = await purgeExpiredAuthTokens()
      if (expiredTokens > 0) {
        log('info', 'expired_auth_tokens_purged', { count: expiredTokens })
      }
      const purged = await runMaintenance()
      const total = purged.idempotency + purged.outbox + purged.audit
      if (total > 0) {
        log('info', 'operational_rows_purged', purged)
      }
    } catch (error) {
      log('warn', 'maintenance_failed', {
        error: error instanceof Error ? error.message : String(error),
      })
    }
  },
  60 * 60 * 1000,
)
maintenance.unref()
const outboxWorker = startOutboxWorker()

let shuttingDown = false

function shutdown(signal: string, exitCode = 0): void {
  if (shuttingDown) return
  shuttingDown = true
  log('info', 'shutdown_started', { signal })

  clearInterval(maintenance)
  clearInterval(outboxWorker)

  const forceExit = setTimeout(() => {
    log('warn', 'shutdown_forced', { signal })
    server.closeAllConnections()
    void closeDatabase()
    process.exit(1)
  }, 10_000)
  forceExit.unref()

  server.close((error) => {
    clearTimeout(forceExit)
    if (error) {
      log('error', 'server_close_failed', { error: error.message })
      exitCode = 1
    }
    void closeDatabase().finally(() => flushMonitoring()).finally(() => {
      log('info', 'shutdown_complete', { signal })
      process.exit(exitCode)
    })
  })
}

async function closeDatabase(): Promise<void> {
  if (config.databaseDriver === 'postgres') await closePostgresDb()
  else db.close()
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('unhandledRejection', (reason) => {
  log('error', 'unhandled_rejection', {
    error: reason instanceof Error ? (reason.stack ?? reason.message) : String(reason),
  })
  captureException(reason, { path: 'unhandledRejection' })
})
process.on('uncaughtException', (error) => {
  log('error', 'uncaught_exception', { error: error.stack ?? error.message })
  captureException(error, { path: 'uncaughtException' })
  shutdown('uncaughtException', 1)
})
