# Ellipse

**The home for ambitious startups.** Ellipse is a full-stack platform where founders publish company profiles, investors discover teams and record funding commitments, and operators offer help through structured requests.

**Live application:** [ellipse-io.vercel.app](https://ellipse-io.vercel.app/)

## Project overview

Ellipse brings startup discovery and founder operations into one product. A founder can create a profile, publish it, track funding activity, and manage incoming help offers. Investors can browse startups and record commitments. The dashboard brings those workflows together with analytics and account tools.

### Highlights for hiring teams

- Built a full-stack product with a React and TypeScript frontend, Express API, and PostgreSQL production database.
- Implemented authentication, email verification and recovery, owner-scoped startup editing, upload validation, and role-aware workflows.
- Made funding and help-request writes transactional and idempotent, with audit events and a durable notification outbox.
- Migrated and verified 86 existing SQLite records in PostgreSQL using additive schema migrations and guarded import tooling.
- Designed a responsive landing experience with GSAP and ScrollTrigger motion, accessible controls, and reduced-motion support.
- Verified the project with a production build, linting, and 76 unit/integration tests.

### Technology

- **Frontend:** React 19, React Router 7, Vite 8, TypeScript 7, Tailwind CSS 4, Lucide icons, Sonner toasts
- **Backend:** Node.js 24, Express 5, PostgreSQL (`pg`), SQLite for local development/tests, Zod validation, Helmet, rate limiting, Multer uploads
- **Auth:** HttpOnly cookie sessions, scrypt password hashing, SHA-256 session tokens
- **Motion:** GSAP + ScrollTrigger and Motion, with reduced-motion support
- **Design:** Bricolage Grotesque headings + Inter body copy, responsive layouts for mobile, tablet, and desktop

---

## Quick start

Requirements: **Node.js 24+** and npm 11+.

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

Local development and tests use SQLite by default. Setting `DATABASE_URL` selects PostgreSQL. Production requires `DATABASE_URL`, initializes and checks PostgreSQL before listening, and never silently falls back to SQLite. The SQLite backup, recovery, and explicit migration scripts remain available for maintenance.

### Demo mode

`DEMO_MODE=false` by default: every visitor signs in with their own account.
This is the production behavior and the recommended setting.

For local demos, set `DEMO_MODE=true`. Every visitor is then automatically
signed in as the account selected by `DEMO_USER_EMAIL` (the local seeded founder
by default), so `/dashboard`, `/publish`, funding, and help requests work
without a login. `/login` and `/signup` redirect to the dashboard, and the
header shows a “Demo account” label instead of sign-out. All visitors share this
account and its changes. With demo mode on and an empty database, sample data is
seeded automatically.

`NODE_ENV=production` **refuses to start** when `DEMO_MODE=true` or
`SEED_DEMO_DATA=true`. Both create shared or known-password accounts, so a real
deployment must use per-user sign-in. Demo mode is a local-only convenience, not
authentication.

### Walk through the application

1. Open `http://localhost:5173`. On a new local database, the API creates the
   SQLite schema and seeds sample startups and founders.
2. Browse `/explore`, filter by category or stage, and open a startup profile
   such as `/startups/nimbus`. Profiles show the company story, goal, funding
   progress, and help activity.
3. Create a separate founder account at `/signup`, then publish a startup from
   `/publish`. The five-step form saves a draft or publishes the profile; owners
   can later edit it from their dashboard.
4. Create or use a second account as an investor. Open someone else’s startup
   and submit **Fund this startup** or **Request help**. Owners cannot fund
   their own startup. In the default `PAYMENTS_PROVIDER=manual` mode, a funding
   entry records a platform commitment; it does not charge a card or move money.
5. Open `/dashboard` to see startup stats, analytics, investments, funding
   activity, and help requests. Use `?tab=analytics` or the dashboard tabs to
   inspect the reporting views.

Email verification is required by default. For local development without a
Resend key, verification and password-reset messages are written to the API
terminal as development previews; open the link shown there. Turnstile checks
are inactive locally unless `TURNSTILE_SECRET_KEY` is configured. These local
shortcuts do not disable production security checks.

### How a request moves through the system

```mermaid
flowchart LR
  Browser[React app] -->|same-origin /api request| API[Express API]
  API --> Guard[Origin, rate-limit, auth and input checks]
  Guard --> Route[Route handler]
  Route --> Service[Domain service]
  Service --> DB{Async database layer}
  DB -->|DATABASE_URL set or production| PG[(PostgreSQL)]
  DB -->|local development or tests| SQLite[(SQLite)]
  Service -->|after commit| Outbox[Notification outbox worker]
  Outbox --> Email[Resend, when configured]
  API --> Storage[Private Supabase Storage or local uploads]
```

- React calls the Express API through the Vite `/api` proxy in development.
  The server checks the request origin, rate limits, session, and Zod schema
  before calling a route’s service.
- The shared async database interface selects PostgreSQL for production and
  SQLite for local development/tests. Funding writes use one transaction for
  the commitment and startup total; idempotency keys make safe retries return
  the original result.
- Email is queued in `notification_outbox` as part of a database write and
  delivered after commit. Provider failures retry through the background
  worker for up to five attempts, so a mail outage does not roll back a
  successful product action.
- Uploads are checked by MIME type and file signature before they are stored.
  Configure all three Supabase variables to use a private bucket; otherwise
  local development writes to `UPLOAD_DIR`.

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
| `node scripts/migrate-sqlite-to-postgres.mjs` | Import a selected SQLite database into PostgreSQL and verify imported rows (run only for a planned migration) |
| `npm test` | Run the unit and integration suite against isolated test data |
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
| `DATABASE_URL` | — | PostgreSQL connection string; required in production; selects PostgreSQL when set locally |
| `DATABASE_PATH` | `server/data/ellipse.db` | SQLite file path for local development, tests, and explicit SQLite maintenance scripts |
| `UPLOAD_DIR` | `server/uploads` | Local upload directory |
| `TRUST_PROXY` | `0` | Hop count; set `1` behind exactly one trusted proxy |
| `SEED_DEMO_DATA` | `true` in dev, `false` in prod | Production refuses `true` |
| `DEMO_MODE` | `false` | Local-only auto sign-in as the demo founder; refused in production |
| `DEMO_USER_EMAIL` | local seeded founder | Account used by local demo mode |
| `EMAIL_VERIFICATION_REQUIRED` | `true` | Keep required for production; disabling it lets unverified users publish, fund, and request help |
| `RESEND_API_KEY` | — | Enables real transactional email; otherwise emails are logged |
| `SUPABASE_URL` / `SUPABASE_SECRET_KEY` / `SUPABASE_STORAGE_BUCKET` | — | Switches uploads from local disk to Supabase Storage (private bucket) |
| `PAYMENTS_PROVIDER` | `manual` | `stripe` enables hosted Checkout, settled by signed webhooks |
| `SENTRY_DSN` / `VITE_SENTRY_DSN` | — | Server and browser error reporting (GlitchTip or Sentry) |
| `TURNSTILE_SECRET_KEY` / `VITE_TURNSTILE_SITE_KEY` | — | CAPTCHA on auth, funding, and help forms |

`APP_ORIGIN` and `DATABASE_URL` are required when `NODE_ENV=production`, so the deployed API has a defined origin policy and cannot silently switch to SQLite.

For a planned SQLite import, set `SQLITE_SOURCE_PATH` to the source file and
`DATABASE_URL` to the PostgreSQL destination, then run
`node scripts/migrate-sqlite-to-postgres.mjs`. The script applies additive
schema migrations, checks that every destination table is empty, and aborts if
it finds existing rows. It does not overwrite populated PostgreSQL data.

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
- Cover image, logo, and PDF pitch-deck uploads (PNG / JPG / WebP / PDF, 5 MB by default and configurable)
- A live profile preview, publishing checklist, and saved progress
- Edit and delete flows from `/dashboard` and `/startups/:slug/edit`

### Accounts and recovery

- `/signup` creates an account, signs it in, and emails a 24-hour verification link
- Verification enforcement is enabled by default and can be configured; when enabled, unverified users can browse and edit, while publishing, funding, and help require a verified address
- A persistent banner and `/verify-email` page resend verification without losing the session
- `/forgot-password` sends a 30-minute, single-use reset link; unknown addresses get the same response
- `/reset-password` sets a new password, verifies the address, and signs out every existing session

### Dashboard

- Personal stats: total raised, unique backers, active startups, open help requests
- Startup management with edit/delete and funding progress
- Funding received and help-request inbox with a one-click email reply
- Investments tab showing every startup the user has backed

### Landing page

The responsive homepage includes a phone showcase, startup ecosystem, feature grid, product stories, media carousel, pricing, FAQ, testimonials, and latest updates. Interactions include the mobile menu, FAQ accordion, carousel controls, and anchor navigation. GSAP and ScrollTrigger drive scroll reveals and ambient motion, with reduced-motion support.

Also included: `/blog` with readable essay modals, a polite 404, and accessible focus states.

---

## Architecture

For a component-by-component mapping of the UI to endpoints, services, database writes, and state transitions, see **[docs/BACKEND-DESIGN.md](docs/BACKEND-DESIGN.md)**. For hosting, database configuration, Docker, and login troubleshooting, see **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.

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
  db.ts           Async database abstraction; SQLite development/test support
  postgres-db.ts  PostgreSQL pool, async queries, nested transactions, after-commit tasks
  postgres-migrations.ts  Additive PostgreSQL schema migrations
  auth.ts         Sessions, scrypt hashing, auth middleware, session purge
  routes/         Thin controllers: auth, startups, dashboard, uploads
  services/       Domain logic, idempotency, audit, email outbox, storage, payments, Turnstile
  serialize.ts    DTOs: cents → amounts, owner joins, progress
  tests/          HTTP + integration unit suite (node:test)
  seed.ts         Deterministic demo data
  uploads/        Local upload fallback (gitignored)
  data/           Local SQLite database (gitignored)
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

The application uses asynchronous database helpers. PostgreSQL is required in production; SQLite is retained for local development, tests, and explicit maintenance tooling. Production startup checks PostgreSQL and applies pending additive migrations before the HTTP server listens.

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
- Email verification with hashed, single-use, expiring tokens; publishing, funding, and help are gated when verification enforcement is enabled (the default)
- Password reset with hashed, single-use, 30-minute tokens; a reset revokes every session and verifies the address
- Session rotation on login, server-side revocation on logout, hourly purge of expired sessions and auth tokens
- Per-IP and per-account login throttles; registration, recovery, resend, upload, funding, and help limits
- Zod schemas on every write path, including a dedicated PATCH schema that cannot reset omitted fields
- Helmet headers, strict production CSP, `x-powered-by` disabled, request body limits, trusted proxy setting
- Origin allowlist on every unsafe method, closing the CSRF gap left by SameSite=Lax
- Global API rate limit plus a stricter auth limiter; reads of `/auth/me` are exempt
- Ownership checks on update, delete, and draft access
- Upload MIME allowlist, magic-byte content checks, a configurable 5 MB default limit, a per-account request cap, and a 100 MB/hour byte budget; PDFs are served as attachments
- Supabase Storage uploads (private bucket) only after validation, date-prefixed keys, short-lived signed URLs, owner-only deletion, local-disk fallback for development
- Turnstile CAPTCHA on registration, login, funding, and help; verification fails closed during a provider outage
- GlitchTip/Sentry (Sentry-compatible) captures unexpected 5xx errors with a request id, scrubbing request bodies, cookies, and credentials
- Idempotency keys for funding and help; audit trail for security-relevant actions
- No secrets are stored in the frontend bundle

---

## Engineering roadmap

The current system is a working product deployment backed by PostgreSQL, with SQLite retained for local development and tests. The next scale improvements are:

1. **Read scaling** — add read replicas and cache public startup discovery and profile reads.
2. **Search and pagination** — add cursor pagination and a dedicated search index as discovery volume grows.
3. **Operations** — add automated point-in-time recovery checks, deployment rollback drills, and a documented disaster-recovery runbook.
4. **Payments ledger** — before settling real money at scale, add a settlement queue and double-entry ledger. Current funding records are platform commitments, not a transfer of money.
5. **Observability** — add distributed tracing and operational alerts alongside the existing structured logs, request ids, audit trail, and readiness probes.

---

## Verification

```bash
npm run build   # frontend + server type-check, production bundle
npm test        # 76 unit/integration tests against isolated test data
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
- Local uploads and SQLite data are gitignored; production PostgreSQL data is managed outside the repository.
- This is a functional product demo; funding commitments are recorded in the platform and do not move real money. Real payments require the provider keys and ledger work described in [docs/API-KEYS.md](docs/API-KEYS.md).
