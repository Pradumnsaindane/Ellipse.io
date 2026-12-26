# Ellipse

**The home for ambitious startups.** Ellipse is a full-stack startup platform: founders publish a company profile, visitors discover and explore it, backers record funding commitments, and operators offer help through structured requests. The marketing homepage is a faithful, responsive recreation of the supplied Apprise reference, rebuilt for the Ellipse brand.

- **Frontend:** React 19, React Router 7, Vite 8, TypeScript 7, Tailwind CSS 4, Lucide icons, Sonner toasts
- **Backend:** Node.js 24, Express 5, built-in `node:sqlite`, Zod validation, Helmet, rate limiting, Multer uploads
- **Auth:** HttpOnly cookie sessions, scrypt password hashing, SHA-256 session tokens
- **Design:** Bricolage Grotesque headings + Inter body copy, 1200px editorial grid, responsive at 390 / 810 / 1200+

---

## Quick start

Requirements: **Node.js 24.22+** (the API uses the built-in `node:sqlite` module) and npm 11+.

```bash
cp .env.example .env   # optional in development; no third-party keys required
npm install
npm run dev
```

- Web app: http://localhost:5173
- API: http://localhost:8787
- Readiness check: http://localhost:8787/api/health
- Liveness check: http://localhost:8787/api/health/live

Vite proxies `/api` and `/uploads` to the API, so the frontend runs from a single origin in development. The API validates its environment at boot and refuses to start with an invalid configuration.

### Demo accounts

All seeded accounts use the password **`Password123!`**.

| Email | Founder | Startup |
| --- | --- | --- |
| `jay@ellipse.dev` | jay saindane | Ellipse |
| `[EMAIL_ADDRESS]` | pradumn saindane |  Ellipse.io|
| `[EMAIL_ADDRESS]` | Lena Ortiz | PulseCare |
| `[EMAIL_ADDRESS]` | Sam Rivera | Orbit Robotics |
| `[EMAIL_ADDRESS]` | Noor Haddad | Craftly |

Seeded accounts are marked email-verified so every flow works immediately. The
login page shows a one-click prefill only in local development; production
builds require real credentials. New accounts can be created from `/signup` and
must confirm their email before publishing, funding, or requesting help.

### Demo mode

`DEMO_MODE=false` by default: every visitor signs in with their own account.
This is the production behavior and the recommended setting.

For local demos, set `DEMO_MODE=true`. Every visitor is then automatically
signed in as **Pradumn Saindane**, so `/dashboard`, `/publish`, funding, and help
requests work without a login. `/login` and `/signup` redirect to the dashboard,
and the header shows a “Demo account” label instead of sign-out. With demo mode
on and an empty database, demo data is seeded automatically.

`NODE_ENV=production` **refuses to start** when `DEMO_MODE=true` or
`SEED_DEMO_DATA=true`. Both create shared or known-password accounts, so a real
deployment must use per-user sign-in. Demo mode is a local-only convenience, not
authentication.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run the API and Vite dev server together |
| `npm run dev:web` | Vite dev server only |
| `npm run dev:api` | API with file watching |
| `npm run build` | Type-check frontend + server and build the production bundle |
| `npm run start` | Run the API and serve the built `dist/` bundle |
| `npm run db:seed` | Initialize the schema; seed demo data only when empty and demo seeding is enabled (never in production) |
| `npm run db:seed:force` | Wipe users, startups, funding, and help requests, then reseed (**destructive** — see below) |
| `npm run db:reset` | Delete the file at the configured `DATABASE_PATH` and recreate it (**destructive** — see below) |
| `npm test` | Run the API integration suite against an isolated SQLite database |
| `npm run lint` | Run Oxlint |

> **Destructive commands:** `db:seed:force` and `db:reset` delete real data
> (the latter removes the file at the configured `DATABASE_PATH`, including
> `-wal`/`-shm` siblings). In production (`NODE_ENV=production`) both refuse
> to run — before opening the database — unless you set the matching
> per-operation override: `ELLIPSE_DESTRUCTIVE_OVERRIDE=seed-force` for
> `db:seed:force`, `ELLIPSE_DESTRUCTIVE_OVERRIDE=db-reset` for `db:reset`.
> `--force` alone never bypasses this. Plain `db:seed` is non-destructive
> and never writes demo accounts in production.

### Configuration

Everything is read through `server/config.ts` and validated with Zod. Copy `.env.example` for the full list. The important production values are:

| Variable | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Enables Secure cookies, strict CSP, and production logging |
| `PORT` | `8787` | API / single-origin app port |
| `HOST` | `127.0.0.1` in dev, `0.0.0.0` in prod | Bind address; keeps dev off the LAN |
| `APP_ORIGIN` | `http://localhost:5173` | Public origin used by CORS-style mutation checks and email links |
| `APP_ORIGINS` | — | Extra comma-separated origins (www, previews) |
| `DATABASE_PATH` | `server/data/ellipse.db` | SQLite file (absolute path on a persistent volume in production) |
| `UPLOAD_DIR` | `server/uploads` | Local upload directory |
| `TRUST_PROXY` | `0` | Hop count; set `1` behind exactly one trusted proxy |
| `SEED_DEMO_DATA` | `true` in dev, `false` in prod | Production refuses `true` |
| `DEMO_MODE` | `false` | Local-only auto sign-in as the demo founder; refused in production |
| `DEMO_USER_EMAIL` | `jay@ellipse.dev` | Account used by demo mode |
| `RESEND_API_KEY` | — | Enables real transactional email; otherwise emails are logged |
| `SUPABASE_URL` / `SUPABASE_SECRET_KEY` / `SUPABASE_STORAGE_BUCKET` | — | Switches uploads from local disk to Supabase Storage (private bucket) |
| `PAYMENTS_PROVIDER` | `manual` | `stripe` enables hosted Checkout, settled by signed webhooks |
| `SENTRY_DSN` / `VITE_SENTRY_DSN` | — | Server and browser error reporting (GlitchTip or Sentry) |
| `TURNSTILE_SECRET_KEY` / `VITE_TURNSTILE_SITE_KEY` | — | CAPTCHA on auth, funding, and help forms |

`APP_ORIGIN` is required when `NODE_ENV=production`, so a deployed instance cannot silently accept cross-site mutations.

### Third-party keys

None are required to run the product. Email, Supabase storage, Stripe Checkout,
GlitchTip/Sentry monitoring, and Turnstile are already wired and stay disabled
until their variables are present; payments fall back to manual pledges. Setup steps, exact variables, and test keys are in
**[docs/API-KEYS.md](docs/API-KEYS.md)**. Nothing in `.env` is exposed to the
browser except `VITE_*` values.

---

## What works

### Discovery

- `/explore` searches by name, tagline, and description with debounced input.
- Filter by category and stage; sort by newest, trending, most funded, or largest goal.
- Paginated results, loading skeletons, empty states, and server-driven category chips.

### Startup profiles

Each published startup has a full profile at `/startups/:slug`:

- Hero cover, logo, stage, category, location, and founder identity
- Long description, problem, solution, market, business model, and traction
- Founded year, team size, website, and uploaded pitch deck
- Funding goal with progress, backer count, help-offer count, and recent backers
- **Fund this startup** and **Request help** dialogs with validation and live UI updates
- Owner-only **Manage startup** link; drafts are visible only to their owner

### Publishing

`/publish` is a five-step form covering the basics, the story, funding, brand assets, and visibility. It supports:

- Draft vs. published states, with drafts returned to the dashboard
- Cover image, logo, and PDF pitch-deck uploads (PNG / JPG / WebP / PDF, up to 8 MB)
- A live profile preview, publishing checklist, and saved progress
- Edit and delete flows from `/dashboard` and `/startups/:slug/edit`

### Accounts and recovery

- `/signup` creates an account, signs it in, and emails a 24-hour verification link
- Unverified accounts can browse and edit their profile; publishing, funding, and help return `403 EMAIL_NOT_VERIFIED`
- A persistent banner and `/verify-email` page resend verification without losing the session
- `/forgot-password` sends a 30-minute, single-use reset link; unknown addresses get the same response
- `/reset-password` sets a new password, verifies the address, and signs out every existing session

### Dashboard

- Personal stats: total raised, unique backers, active startups, open help requests
- Startup management with edit/delete and funding progress
- Funding received and help-request inbox with a one-click email reply
- Investments tab showing every startup the user has backed

### Landing page

The homepage follows the reference structure in order: navigation, hero with phone showcase, awards, bento grid, three alternating feature stories, credibility panel, media carousel, smart tools, pricing, FAQ, testimonials, latest updates, download banner, footer, and the oversized “Create Apps / Wow” ticker. Interactions include the mobile menu, FAQ accordion, carousel controls, and anchor navigation.

Also included: `/blog` with readable essay modals, a polite 404, accessible focus states, reduced-motion support, and responsive layouts verified at 390px, 810px, and 1200px.

---

## Architecture

For a component-by-component mapping of the UI to endpoints, services, database writes, and state transitions, see **[docs/BACKEND-DESIGN.md](docs/BACKEND-DESIGN.md)**. For production hosting, persistent-disk requirements, Docker, and login troubleshooting, see **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.

```
src/
  components/
    landing/      Homepage sections
    layout/       Header, footer, auth shell
    startups/     Startup card + multi-step form
    ui/           Button, Input, Badge, Modal, Avatar, …
  pages/          Route-level screens
  lib/            API client, auth context, types, formatting
  assets/         Landing imagery, people photos, logo
server/
  index.ts        Bootstrap: migrations, seed, listen, janitors, graceful shutdown
  instrument.ts   Monitoring bootstrap (Sentry-compatible), imported first
  monitoring.ts   Error capture + shutdown flush (no-op without a DSN)
  app.ts          Express composition: security, limits, routes, static, errors
  config.ts       Environment parsing + validation (Zod), origin allowlist
  http.ts         Request ids, structured access logs, origin guard, error mapper
  logger.ts       JSON logs in production, readable logs in development
  db.ts           Versioned migrations, prepared helpers, WAL transactions
  auth.ts         Sessions, scrypt hashing, auth middleware, session purge
  routes/         Thin controllers: auth, startups, dashboard, uploads
  services/       Domain logic, idempotency, audit, email outbox, storage, payments, Turnstile
  serialize.ts    DTOs: cents → amounts, owner joins, progress
  tests/          HTTP + integration unit suite (node:test)
  seed.ts         Deterministic demo data
  uploads/        Local upload fallback (gitignored)
  data/           SQLite database (gitignored)
```

### Data model

| Table | Purpose |
| --- | --- |
| `users` | Founders and backers; scrypt password hashes, avatar, bio, role, `email_verified_at` |
| `sessions` | Hashed session tokens with expiry |
| `auth_tokens` | Hashed, single-use email-verification and password-reset tokens with expiry |
| `startups` | Company profile, story fields, goal/funded cents, status, owner |
| `funding` | Individual commitments with amount, note, investor, timestamp |
| `help_requests` | Structured offers of help with contact email and status |
| `idempotency_keys` | Replay-safe money/message writes keyed by user + scope + key |
| `audit_events` | Append-only security trail for auth, publishing, funding, help, uploads |
| `notification_outbox` | Durable email queue with retry count and provider id |
| `schema_migrations` | Applied migration ids for safe additive deploys |

Money is stored in integer cents. Funding inserts and the startup total update happen in one transaction. Indexes cover status/date feeds, category, owner, funded totals, and both funding/help lookup paths. Migrations are additive and run automatically at boot, so an existing database upgrades in place.

### API

| Method | Route | Notes |
| --- | --- | --- |
| `GET` | `/api/health` | Readiness probe (database readable + writable) |
| `GET` | `/api/health/live` | Liveness probe (process only) |
| `POST` | `/api/auth/register` | Create account + session |
| `POST` | `/api/auth/login` | Rate-limited sign-in |
| `POST` | `/api/auth/logout` | Destroy session |
| `GET` | `/api/auth/me` | Current user, including `emailVerified` |
| `POST` | `/api/auth/verify-email` | Consume a single-use verification token |
| `POST` | `/api/auth/resend-verification` | Resend the verification link (signed in, rate-limited) |
| `POST` | `/api/auth/forgot-password` | Queue a reset link; always returns the same response |
| `POST` | `/api/auth/reset-password` | Set a new password; revokes every session |
| `GET` | `/api/startups` | Search, filters, sort, pagination |
| `GET` | `/api/startups/featured` | Top funded published startups |
| `GET` | `/api/startups/:slug` | Profile + recent backers; owner sees drafts |
| `POST` | `/api/startups` | Create a startup |
| `PATCH` | `/api/startups/:id` | Owner-only update |
| `DELETE` | `/api/startups/:id` | Owner-only delete |
| `POST` | `/api/startups/:id/fund` | Record a commitment (not your own startup); supports `Idempotency-Key` |
| `POST` | `/api/startups/:id/help` | Send a help request; supports `Idempotency-Key` |
| `GET` | `/api/dashboard` | Owner stats, startups, funding, inbox, investments |
| `POST` | `/api/uploads` | Authenticated image/PDF upload with magic-byte validation |

Errors are consistent JSON: `{ "error": { "code", "message", "details?", "requestId" } }`. Every response carries `X-Request-Id`, and the same id appears in structured logs.

Send `Idempotency-Key: <uuid>` on funding and help requests. A retry with the same key and body replays the original response (`Idempotent-Replayed: true`) instead of double-charging or duplicating the request. Reusing a key with a different body returns `409 IDEMPOTENCY_KEY_REUSED`.

### Security

- HttpOnly, SameSite=Lax cookies; `Secure` automatically enabled when `NODE_ENV=production`
- `__Host-` session cookie prefix in production, blocking sibling-subdomain cookie injection
- scrypt password hashing with per-user salts, timing-safe comparison, and a dummy hash so unregistered emails take the same time as wrong passwords
- Email verification with hashed, single-use, expiring tokens; publishing, funding, and help require a verified address
- Password reset with hashed, single-use, 30-minute tokens; a reset revokes every session and verifies the address
- Session rotation on login, server-side revocation on logout, hourly purge of expired sessions and auth tokens
- Per-IP and per-account login throttles; registration, recovery, resend, upload, funding, and help limits
- Zod schemas on every write path, including a dedicated PATCH schema that cannot reset omitted fields
- Helmet headers, strict production CSP, `x-powered-by` disabled, request body limits, trusted proxy setting
- Origin allowlist on every unsafe method, closing the CSRF gap left by SameSite=Lax
- Global API rate limit plus a stricter auth limiter; reads of `/auth/me` are exempt
- Ownership checks on update, delete, and draft access
- Upload MIME allowlist, magic-byte content checks, an 8 MB limit, a per-account request cap, and a 100 MB/hour byte budget; PDFs are served as attachments
- Supabase Storage uploads (private bucket) only after validation, date-prefixed keys, short-lived signed URLs, owner-only deletion, local-disk fallback for development
- Turnstile CAPTCHA on registration, login, funding, and help; verification fails closed during a provider outage
- GlitchTip/Sentry (Sentry-compatible) captures unexpected 5xx errors with a request id, scrubbing request bodies, cookies, and credentials
- Idempotency keys for funding and help; audit trail for security-relevant actions
- No secrets are stored in the frontend bundle

---

## Scaling to millions of users

The repository runs on a single Node process with SQLite so it is easy to start and demo. The code is deliberately shaped so the scale path is an infrastructure migration, not a rewrite:

1. **Stateless web tier** — the Express API keeps no in-process state beyond SQLite. Move sessions to Redis, run N containers behind a load balancer, and enable autoscaling on CPU/RPS.
2. **PostgreSQL** — replace `node:sqlite` with Postgres (pgBouncer in transaction mode). The existing schema and indexes translate directly; add read replicas for explore/profile traffic and route writes to the primary.
3. **Keyset pagination + search** — switch `/api/startups` from `LIMIT/OFFSET` to cursor pagination and add a dedicated search service (Typesense, Meilisearch, or OpenSearch) for full-text and faceted discovery.
4. **Caching** — Redis for session lookups, category counts, homepage strips, and short-lived explore feeds. Add HTTP cache headers / a CDN for public profiles and marketing pages.
5. **Media** — Supabase Storage with signed URLs for private files is wired. Next: image transformations at the edge and a lifecycle rule for orphaned uploads.
6. **Funding write path** — idempotency keys, a single transaction, audit rows, Stripe Checkout, and signed, idempotent webhooks are in place. Before moving real money at scale: a settlement queue and double-entry ledger (see [docs/API-KEYS.md](docs/API-KEYS.md)).
7. **Read models** — materialize “trending” and category feeds; compute totals from the ledger into a `startup_stats` table or cache rather than scanning `funding` on every request.
8. **Observability** — structured JSON logs, request ids, readiness checks, and audit events already ship. Add OpenTelemetry traces, RED/USE metrics, error tracking, and alerting on auth failures, funding spikes, and p95 latency.
9. **Operations** — infrastructure as code, blue/green deploys, automated backups and point-in-time recovery, multi-AZ Postgres, CDN edge caching, and a documented DR runbook.

---

## Verification

```bash
npm run build   # frontend + server type-check, production bundle
npm test        # 24 integration/unit tests against a throwaway database
npm run lint
```

The suite covers health/readiness (including writable storage), registration
and duplicate email, email-verification gating and single-use links, password
reset and session revocation, every seeded user signing in with their own email,
session cookies and rotation, demo-mode auto sign-in and dashboard access, draft
privacy, publishing, funding transaction + idempotent replay + self-funding
rejection, help requests, dashboard aggregation, search escaping, upload content
spoofing, object-storage key generation, Turnstile’s missing-token rejection,
origin rejection, logout revocation, audit writes, production demo/seeding
refusal, and the shared 404 envelope.

## Notes

- The supplied Apprise screenshot and copy deck are used as the visual source of truth; branding, copy where practical, and the product story are adapted for Ellipse.
- Uploaded files and the SQLite database are gitignored and recreated automatically.
- This is a functional product demo; funding commitments are recorded in the platform and do not move real money. Real payments require the provider keys and ledger work described in [docs/API-KEYS.md](docs/API-KEYS.md).
