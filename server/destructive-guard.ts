/**
 * Production safeguard for destructive operator scripts (seed --force,
 * db:reset). This module is intentionally pure — it imports nothing from the
 * application — so CLI wrappers can evaluate it *before* importing anything
 * that opens the database.
 *
 * Rules:
 * - Outside production (`NODE_ENV` unset or not `production`): allowed, so
 *   development and test workflows are unchanged.
 * - In production: refused unless `ELLIPSE_DESTRUCTIVE_OVERRIDE` is set to
 *   the exact operation name. Each operation has its own token, so approval
 *   for one destructive action never authorizes another, and ordinary flags
 *   such as `--force` alone can never bypass the protection.
 */

export type DestructiveOperation = 'seed-force' | 'db-reset'

export const DESTRUCTIVE_OVERRIDE_ENV = 'ELLIPSE_DESTRUCTIVE_OVERRIDE'

export interface DestructiveVerdict {
  allowed: boolean
  reason: string
}

export function checkDestructiveAllowed(
  operation: DestructiveOperation,
  env: Record<string, string | undefined> = process.env,
): DestructiveVerdict {
  if (env.NODE_ENV !== 'production') {
    return { allowed: true, reason: '' }
  }
  if (env[DESTRUCTIVE_OVERRIDE_ENV] === operation) {
    return { allowed: true, reason: '' }
  }
  return {
    allowed: false,
    reason:
      `Refusing destructive operation "${operation}" in production. ` +
      `--force alone is not enough: set ${DESTRUCTIVE_OVERRIDE_ENV}=${operation} ` +
      `to confirm this exact operation, then re-run. No database was opened or modified.`,
  }
}

/** CLI helper: prints the refusal reason and exits non-zero when refused. */
export function exitIfDestructiveRefused(
  operation: DestructiveOperation,
  env: Record<string, string | undefined> = process.env,
): void {
  const verdict = checkDestructiveAllowed(operation, env)
  if (!verdict.allowed) {
    console.error(verdict.reason)
    process.exit(1)
  }
}
