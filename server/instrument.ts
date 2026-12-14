/**
 * Imported first by server/index.ts so Sentry is initialised before Express,
 * the database, or route modules are evaluated.
 */
import { initMonitoring } from './monitoring.ts'

initMonitoring()
