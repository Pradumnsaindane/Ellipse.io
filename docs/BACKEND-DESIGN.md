# Ellipse backend design — design components → runtime behavior

This document is the contract between the **UI components in the design** and the **backend logic that makes them work**. It answers three questions for every component:

1. **What does the component show?**
2. **Which backend contract does it use?**
3. **What happens inside the backend, and what changes in the database?**

The backend is organised as thin HTTP **routes** + domain **services** + a SQLite **repository** layer (`db.ts`). Routes own transport concerns (auth middleware, validation, status codes). Services own business rules, transactions, and data shaping. This keeps each design component mapped to one clearly named service function.

---

## 1. One-page mental model

```
Design component
      │  (user action / mount)
      ▼
src/lib/api.ts          → typed fetch, credentials: include
      │
      ▼
Express route           → auth, Zod validation, HTTP status
      │
      ▼
server/services/*       → business rules, permissions, transactions
      │
      ▼
server/db.ts            → prepared SQL, indexes, WAL transactions
      │
      ▼
server/serialize.ts     → DTOs (camelCase, cents → currency)
      │
      ▼
React state + Sonner toast
```

**Golden rules**

- Money is stored as integer **cents** and converted only at the DTO boundary.
- Every write is validated by Zod **and** checked for ownership before touching the database.
- A funding commitment writes a ledger row **and** updates the startup total in one `BEGIN IMMEDIATE` transaction.
- Draft startups are never visible to non-owners, even if the slug is known.
- The browser never receives a password hash or another user's private data.

---

## 2. Design component → backend contract map

### 2.1 Landing page components (presentation only)

These components are driven by local constants/assets. They intentionally have **no backend calls**, so the marketing page stays static, cacheable, and fast.

| Design component | What it renders | Backend contract | Why no backend |
| --- | --- | --- | --- |
| `SiteHeader` (landing) | Floating nav + CTA | none | Links navigate to client routes; auth state comes from the shared `AuthProvider` `/api/auth/me` bootstrap |
| `HeroSection` | Headline, store buttons, phone showcase, "More startups" pill | none → `/explore` client link | Pure visual; the pill just navigates |
| `AwardsSection` | Laurels, trust line, three rating chips | none | Static social proof |
| `BentoSection` | Six feature cards, phone, swatches, task list, video tile | none → `/signup` CTAs | Product storytelling |
| `FeatureStories` | Three alternating story rows | none → `/#pricing` | Static copy + reference crops |
| `CredibilitySection` | Stars, avatar stack, logo grid | none | Static |
| `CarouselSection` | Three-slide media carousel | none | Client-side scrolling only |
| `SmartToolsSection` | Three tool cards + strip | none | Static |
| `PricingSection` | Basic/Premium cards, assurance bar | none | No checkout in this demo (intentionally configurable) |
| `FaqSection` | Accordion with first answer open | none | Client state |
| `TestimonialsSection` | Asymmetric review grid | none | Static |
| `LatestUpdatesSection` | Three article cards | none → `/blog` links | Client route |
| `DownloadSection` | Photographic banner + store buttons | none | External store links left configurable |
| `SiteFooter` | Slim bar + "Create Apps / Wow" ticker | none | Static |

### 2.2 Platform components (backend-driven)

| Design component | User action | Endpoint | Service function | Tables read/written | Result |
| --- | --- | --- | --- | --- | --- |
| `ExplorePage` search/filters | Type, pick chip, sort, paginate | `GET /api/startups` | `listStartups()` | `startups`, `users` | Paginated published cards |
| `StartupCard` | Render card | derived from list response | `toStartupSummary()` | — | Logo, cover, progress %, owner |
| `StartupDetailPage` header/story | Open profile | `GET /api/startups/:slug` | `getStartupBySlug()` | `startups`, `users`, `funding`, `help_requests` | Full profile + recent backers |
| Funding modal | Commit amount | `POST /api/startups/:id/fund` | `recordFunding()` | `funding` INSERT, `startups` UPDATE | New progress, backer count, toast |
| Help modal | Offer mentorship/intros | `POST /api/startups/:id/help` | `requestHelp()` | `help_requests` INSERT | New help count, toast |
| `PublishStartupPage` / `StartupForm` | Save or publish | `POST /api/startups` | `createStartup()` | `startups` INSERT | New draft/published profile |
| `EditStartupPage` | Update profile | `PATCH /api/startups/:id` | `updateStartup()` | `startups` UPDATE | Updated summary |
| `DashboardPage` start-ups list | Delete startup | `DELETE /api/startups/:id` | `deleteStartup()` | cascading deletes | Row removed |
| `DashboardPage` stats/tabs | Open dashboard | `GET /api/dashboard` | `getDashboard()` | all four tables | Stats, inbox, funding, investments |
| `LoginPage` / `SignupPage` | Authenticate | `POST /api/auth/login`, `/register` | `authenticate()`, `registerUser()` | `users`, `sessions` | HttpOnly cookie + public user |
| `VerifyEmailPage` + header banner | Confirm address | `POST /api/auth/verify-email`, `/resend-verification` | `verifyEmailToken()`, `resendVerificationEmail()` | `users`, `auth_tokens` | Verified badge; publishing unlocked |
| `ForgotPasswordPage` / `ResetPasswordPage` | Recover access | `POST /api/auth/forgot-password`, `/reset-password` | `requestPasswordReset()`, `resetPassword()` | `users`, `auth_tokens`, `sessions` DELETE | New password; all sessions signed out |
| `SiteHeader` user menu | Sign out | `POST /api/auth/logout` | `logoutUser()` | `sessions` DELETE | Cookie cleared |
| `StartupForm` uploads | Choose image/PDF | `POST /api/uploads` | `assertAllowedUpload()`, `uploadFilename()`, `storeUpload()` | `server/uploads/*` or R2/S3 | URL stored in form field |
| `BlogPage` | Read essay | none | — | — | Local article content + modal |

---

## 3. Detailed runtime flows (how it works)

### 3.1 Explore: type → debounce → filter → paginate

```mermaid
sequenceDiagram
  participant U as User
  participant C as ExplorePage
  participant A as api.listStartups()
  participant R as GET /api/startups
  participant S as startup-service.listStartups()
  participant D as SQLite

  U->>C: types "climate"
  C->>C: 320ms debounce, reset page=1
  C->>A: {q, category, stage, sort, page, limit}
  A->>R: query string (credentials included)
  R->>R: parseBody(listStartupsQuerySchema)
  R->>S: listStartups(query)
  S->>D: COUNT(*) + SELECT ... LIMIT ? OFFSET ?
  D-->>S: rows + total
  S-->>R: {items, page, totalPages, categories}
  R-->>C: 200 JSON
  C->>C: render StartupCard grid / skeleton / empty state
```

**Behaviour rules**
- `category=All` and `stage=All` are omitted from SQL filters.
- `trending` = funded DESC then newest; `most_funded` = funded DESC; `goal` = goal DESC.
- `limit` is capped at 24 server-side; the UI requests 9.
- Search is a case-insensitive `LIKE` over name, tagline, and description.

### 3.2 Startup profile: public vs owner view

```mermaid
sequenceDiagram
  participant C as StartupDetailPage
  participant S as getStartupBySlug(slug, viewerId)
  participant D as SQLite

  C->>S: GET /api/startups/:slug (cookie sent)
  S->>D: SELECT startup JOIN owner
  alt row missing
    S-->>C: 404 STARTUP_NOT_FOUND
  else status=draft and viewer is not owner
    S-->>C: 404 (hidden from public)
  else visible
    S->>D: COUNT funding, COUNT help, last 6 backers
    S-->>C: {startup, isOwner}
  end
  C->>C: owner sees "Manage startup"; funding CTA disabled for owner
```

### 3.3 Funding commitment (the critical write path)

```mermaid
sequenceDiagram
  participant U as Backer
  participant M as Fund modal
  participant S as recordFunding()
  participant D as SQLite

  U->>M: amount + optional note, submit
  M->>S: POST {amount, message}
  S->>S: validate min $10, max $10M
  S->>D: SELECT startup (must be published)
  S->>S: reject if investor is the owner
  S->>D: BEGIN IMMEDIATE
  S->>D: INSERT funding(committed)
  S->>D: UPDATE startups SET funded_cents = funded_cents + ?
  S->>D: COMMIT
  S-->>M: {pledge, funded, fundingGoal, progress}
  M->>M: update progress bar + backer list, show success toast
```

**Why a transaction:** a crash after the INSERT but before the UPDATE would show money received without a matching total. `BEGIN IMMEDIATE` serialises concurrent pledges so two backers cannot lose an update.

**Current limitation (documented in README):** this records an intent, not a payment. Production replaces it with a payment provider + webhook + idempotency key and an append-only ledger.

### 3.4 Help request

- Validation: kind ∈ `mentorship|partnership|hiring|customers|other`, message 10–2000 chars, valid contact email.
- The startup must be published.
- Insert into `help_requests` with `status='open'`.
- The founder's Dashboard "Help requests" tab reads it immediately; the reply action opens `mailto:` with the stored contact email.
- UI increments `helpCount` locally from the response; the next full refetch is authoritative.

### 3.5 Publish / edit startup

- `StartupForm` collects five sections (basics, story, funding, media, visibility) into one `StartupInput` object.
- Zod enforces: name ≥ 2, tagline ≥ 10, description ≥ 40, enum category/stage, http(s) URLs, goal ≥ 0.
- `status: 'draft'` → row created but invisible in Explore; user returns to Dashboard.
- `status: 'published'` → row appears in Explore and can receive funding/help.
- Slugs are generated with `slugify()` and suffixed `-2`, `-3`, … on collision.
- Edit is owner-only (`403 FORBIDDEN` otherwise) and cannot change `owner_id`, `funded_cents`, or `id`.

### 3.6 Dashboard aggregation

One authenticated request fans out to four reads with owner predicates:

| Widget | Query | Limit |
| --- | --- | --- |
| Stats | four scalar subqueries over `funding`, `startups`, `help_requests` | — |
| My startups | `startups` joined to owner with correlated counts | all |
| Funding received | `funding` where startup owner = me | 20 |
| Help inbox | `help_requests` where startup owner = me, newest first | 30 |
| Investments | `funding` where investor = me | 20 |

`totalRaised` and amounts are divided by 100 when serialised; the frontend only formats, never calculates money.

### 3.7 Auth + session lifecycle

```mermaid
stateDiagram-v2
  [*] --> registered: POST /register (email unverified)
  registered --> verified: POST /verify-email (24h token)
  registered --> authenticated: POST /login
  verified --> authenticated: POST /login
  authenticated --> authenticated: cookie sent on every /api call
  authenticated --> anonymous: POST /logout or 30-day expiry
  authenticated --> authenticated: POST /reset-password (all sessions revoked)
```

- Password: scrypt with a random 16-byte salt; comparison uses `timingSafeEqual`.
- Session token: 32 random bytes, base64url; only its SHA-256 hash is stored in `sessions`.
- Cookie: `HttpOnly`, `SameSite=Lax`, `Secure` in production, `__Host-` prefix in production, 30-day expiry.
- `attachUser` runs on every request; `requireAuth` guards all write routes and the dashboard.
- `requireVerifiedEmail` guards startup creation, funding, and help requests. It returns `403 EMAIL_NOT_VERIFIED`; browsing, dashboards, profile edits, and uploads stay available.
- Email verification: a 32-byte token is emailed; `auth_tokens` stores only its SHA-256 hash with a 24-hour TTL. Tokens are single-use, replaced when reissued, and a 60-second cooldown prevents mail flooding.
- Password reset: same hashed-token model with a 30-minute TTL. Completing a reset marks the address verified and deletes every session for the user.
- `POST /forgot-password` returns `{ ok: true }` for registered and unknown addresses alike; login uses a dummy hash so unknown emails take the same time as wrong passwords.
- With `DEMO_MODE=true`, `attachUser` falls back to the exact seeded founder (`DEMO_USER_EMAIL`) when there is no valid session. The dashboard and every write work without a login; a real session still takes precedence. It is off by default and production refuses to boot with it enabled, because it is a shared account rather than authentication.
- Auth endpoints have a stricter rate limit (30 / 15 min) than the general API (600 / 15 min). Registration, login, recovery, and resend have their own budgets; see `server/app.ts`.

---

## 4. Validation, error, and permission matrix

| Component / action | Validation | Domain rule | Error code |
| --- | --- | --- | --- |
| Explore query | `page ≥ 1`, `limit ≤ 24`, enum sort | All/stage filters ignored when "All" | `VALIDATION_ERROR` |
| Profile by slug | non-empty slug | Draft hidden from non-owner | `STARTUP_NOT_FOUND` |
| Create startup | Zod `startupSchema` | Slug uniqueness | `VALIDATION_ERROR` |
| Edit / delete | partial Zod schema | `owner_id === user.id` | `FORBIDDEN` |
| Fund | `$10..$10M`, note ≤ 500 | Published, not own startup | `OWN_STARTUP`, `STARTUP_NOT_FOUND` |
| Help | kind enum, message 10–2000, email | Published startup | `VALIDATION_ERROR` |
| Upload | MIME allowlist, ≤ 8 MB, 1 file | Authenticated | `INVALID_FILE`, `LIMIT_FILE_SIZE` |
| Login | email shape, password present | Constant failure message | `INVALID_CREDENTIALS` |
| Register | name/email/password rules | Unique email | `EMAIL_TAKEN` |
| Publish / fund / help | valid body + verified account | Ownership and published-state rules | `EMAIL_NOT_VERIFIED` |
| Verify email | token 20–200 chars | Unused and unexpired | `INVALID_TOKEN`, `EXPIRED_TOKEN` |
| Forgot password | email shape | Same response for unknown addresses | `VALIDATION_ERROR` only |
| Reset password | token + password ≥ 12 | Unused and unexpired; revokes sessions | `INVALID_TOKEN`, `EXPIRED_TOKEN` |

All failures use one envelope: `{ "error": { "code", "message", "details?" } }`. The client surfaces `error.message` through Sonner toasts or inline form errors.

---

## 5. State machines

**Startup visibility**

```mermaid
stateDiagram-v2
  [*] --> draft: POST /startups (status=draft)
  draft --> published: PATCH status=published
  published --> draft: PATCH status=draft
  published --> [*]: DELETE (cascades funding + help)
```

**Funding pledge**

```
[committed] → recorded in funding ledger → reflected in startups.funded_cents
```
There is no "paid" state in the demo; production adds `pending → settled | failed` with webhook reconciliation.

**Help request**

```
[open] → (founder replies by email) → [closed]  (future status transition)
```

---

## 6. Concurrency, caching, and idempotency

- SQLite runs in WAL mode with `busy_timeout = 5000`; funding uses `BEGIN IMMEDIATE`.
- Local uploads are served with `maxAge=30d, immutable`; R2/S3 objects use `max-age=31536000, immutable` under `uploads/YYYY/MM/`. The SPA `index.html` is `no-cache` and held in memory.
- Public GET responses can be cached behind a CDN safely; `/api/dashboard` and `/api/auth/me` are user-specific and must not be cached.
- Funding and help accept `Idempotency-Key`. The key is unique per user + scope, stores the response body, and replays it on retry; a different body with the same key is rejected. See section 8.

---

## 7. Scale path (what changes, what does not)

| Concern | Current implementation | At millions of users |
| --- | --- | --- |
| API | Single stateless Express process | N containers behind a load balancer, autoscaled |
| Database | SQLite + WAL + indexes | PostgreSQL primary + read replicas, pgBouncer |
| Explore search | `LIKE` + `LIMIT/OFFSET` | Typesense/OpenSearch + keyset pagination |
| Sessions | Hashed tokens in SQLite | Redis with TTL |
| Auth tokens | Hashed, single-use rows in SQLite | Redis with TTL + replay protection |
| Uploads | Local `server/uploads` or R2/S3 + CDN | Private bucket + signed URLs for pitch decks |
| Funding | Synchronous transaction + idempotency + audit | Queue + Stripe webhooks + double-entry ledger |
| Feeds | Counts computed per request | Materialised `startup_stats` / cached DTOs |
| Observability | Structured logs + request ids + audit table + Sentry | OpenTelemetry, metrics, alerts |

The **service function names and DTOs stay the same**; only the implementations behind them change. That is why the component map above remains valid at scale.

---

## 8. Operational hardening (implemented)

### 8.1 Boot sequence

```
server/index.ts
  ├─ config.ts          parse + validate env (fail fast)
  ├─ createApp()
  │    ├─ db.ts         run pending migrations in a transaction
  │    ├─ requestContext X-Request-Id + access log
  │    ├─ Helmet/CSP, origin guard, body limits, cookies
  │    └─ mount /api routes, /uploads, SPA, error handler
  ├─ seedIfEmpty()      only when SEED_DEMO_DATA is enabled
  ├─ purgeExpiredSessions()
  ├─ purgeExpiredAuthTokens()
  ├─ listen()
  ├─ hourly maintenance (sessions, auth tokens, idempotency keys, sent email, old audit)
  └─ email outbox worker
```

`SIGINT` / `SIGTERM` stop accepting connections, clear timers, close SQLite, and
force-exit after 10 seconds if a socket refuses to drain.

### 8.2 Request lifecycle

Every request gets `req.requestId` (honouring a safe inbound `X-Request-Id`) and
an `X-Request-Id` response header. On `finish`, one structured log line records
method, path, status, duration, user id, and request id. Errors return the same
id inside the JSON envelope.

The **origin guard** runs before authentication. Any `POST`/`PATCH`/`DELETE`
with an `Origin` header must match `APP_ORIGIN`/`APP_ORIGINS` (plus localhost in
development). Non-browser clients without `Origin` still work.

### 8.3 Idempotent writes

```
POST /startups/:id/fund
  Idempotency-Key: <uuid>
        │
        ├─ no key ───────────────► execute once
        ├─ key exists, same hash ─► replay stored status + body
        ├─ key exists, diff hash ─► 409 IDEMPOTENCY_KEY_REUSED
        └─ new key ───────────────► INSERT processing → execute → UPDATE completed
                                        └─ failure: DELETE row so retry is allowed
```

Hashed request payloads are compared before replay. The frontend generates a key
for every funding/help submission; integrations should reuse the same key when
retrying the same logical request.

### 8.4 Audit trail

`audit_events` is append-only and records actor, action, entity, metadata, IP,
and user agent for: register, login, logout, email verification and resends,
password-reset requests and completions, startup create/update/delete, funding,
help, and uploads. Writes are best-effort and never fail the request.

### 8.5 Transactional email outbox

Registration, verification resend, password reset, password change, funding, and
help insert an email row into `notification_outbox` inside the same process. A
bounded worker drains it every 30 seconds:

- no `RESEND_API_KEY` → log a preview and mark `skipped`
- provider success → `sent` + provider id
- provider failure → `failed`, increment `attempts`, stop after 5
- multiple instances are safe because rows move out of the pending state

Provider calls happen outside the request, so a slow email API cannot add
latency to signup or funding.

### 8.6 Upload safety

Multer buffers at most one 8 MB file in memory. The route then checks the
declared MIME allowlist **and** the file signature (PNG/JPEG/WebP/PDF). Only
validated bytes reach `storage-service.ts`, which writes to R2/S3 when
configured or to local disk with `flag: 'wx'` otherwise. Invalid content never
reaches either backend. PDFs are served with `Content-Disposition: attachment`
and every upload response sets `X-Content-Type-Options: nosniff`.

### 8.7 Migrations and configuration

`schema_migrations` records each applied migration. Existing databases adopt
the runner because the first migration is idempotent (`CREATE TABLE IF NOT
EXISTS`). All environment reads live in `server/config.ts`; production requires
`APP_ORIGIN`, disables demo seeding by default, and enables Secure cookies,
strict CSP, and JSON logs.

### 8.8 Monitoring and bot protection

`server/instrument.ts` initialises Sentry before Express; the shared error
handler captures unexpected failures with request id, method, path, and user id.
`flushMonitoring()` runs during graceful shutdown. Without `SENTRY_DSN` every
call is a no-op. The browser SDK is a lazy chunk that is only built and loaded
when `VITE_SENTRY_DSN` exists.

`verifyTurnstile()` runs before the auth, funding, and help service calls. It
fails closed with `CAPTCHA_UNAVAILABLE` when Cloudflare cannot be reached, and
the one-time token is excluded from idempotency hashes so retries still replay.

### 8.9 Tests

`npm test` starts the real Express app on an ephemeral port against a throwaway
SQLite file and covers auth, email-verification gating and single-use links,
password reset with session revocation, demo-mode auto sign-in, draft privacy,
publishing, funding transaction + idempotency + self-funding rejection, help
requests, dashboard aggregation, search escaping, upload spoofing, origin
rejection, logout revocation, audit writes, the 404 envelope, object-storage key
generation, Turnstile’s missing-token rejection, seeded per-user login, and
production demo/seeding refusal.

### 8.10 Deliberate tradeoffs and remaining launch work

These are known and accepted for the current single-service deployment. Each is
a scale or product decision, not an oversight.

| Item | Current behavior | Next step |
| --- | --- | --- |
| Signup reveals registered emails | `409 EMAIL_TAKEN`, like most consumer apps | Keep the rate limit, or switch to “check your inbox” plus a notice email |
| Session lifetime | 30-day absolute expiry; no idle timeout | Add `last_seen_at` and a shorter idle window for high-risk accounts |
| Funding | Recorded pledges; no money moves | Stripe/Razorpay checkout, signed webhooks, append-only ledger, KYC |
| Uploads | Validated original bytes, MIME + magic-byte checked | Re-encode images, scan with AV, serve decks through signed URLs |
| SQLite | Single writer, one replica | PostgreSQL before horizontal scaling; keep service DTOs unchanged |
| Email delivery | Outbox, retried 5×; `skipped` without a key | Resend with SPF/DKIM/DMARC; alert on `email_delivery_failed` |

---

## 9. Source map

| Layer | Files |
| --- | --- |
| UI components | `src/components/landing/*`, `src/components/startups/*`, `src/pages/*` |
| Typed client | `src/lib/api.ts`, `src/lib/types.ts`, `src/lib/auth-context.ts` |
| Bootstrap | `server/index.ts`, `server/instrument.ts`, `server/config.ts`, `server/logger.ts` |
| Monitoring | `server/monitoring.ts`, `src/lib/monitoring.ts` |
| HTTP composition | `server/app.ts`, `server/http.ts`, `server/express.d.ts` |
| HTTP routes | `server/routes/{auth,startups,dashboard,uploads}.ts` |
| Domain services | `server/services/{auth,startup,dashboard,upload,storage,turnstile}-service.ts` |
| Operations services | `server/services/{idempotency,audit,notification,maintenance}-service.ts`, `email-templates.ts` |
| Persistence | `server/db.ts`, `server/serialize.ts`, `server/seed.ts` |
| Tests | `server/tests/*.test.ts` |
| Security & secrets | `server/auth.ts`, `server/lib.ts`, `docs/API-KEYS.md` |
