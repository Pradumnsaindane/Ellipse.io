/**
 * Production entry point (`npm run start:prod`).
 *
 * Guarantees `NODE_ENV=production` is set before any application module —
 * including `server/config.ts` — is loaded, so a host that forgets to export
 * it cannot silently boot in development posture (weaker security headers,
 * insecure cookies, demo-data seeding). If `NODE_ENV` is explicitly set to a
 * conflicting value, this fails loudly instead of overriding operator intent.
 * No shell env syntax is used, so the command works unchanged on macOS,
 * Linux, and Windows. Docker is unaffected: it sets `NODE_ENV=production`
 * itself and keeps running `node server/index.ts` directly.
 */
const existing = process.env.NODE_ENV
if (existing && existing !== 'production') {
  console.error(
    `Refusing to start: NODE_ENV is set to "${existing}" but this command requires "production". ` +
      'Unset NODE_ENV or set it to production, then retry. For local development use `npm run dev:api`.',
  )
  process.exit(1)
}

process.env.NODE_ENV = 'production'
await import('../server/index.ts')
