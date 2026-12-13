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
npm install
npm run dev
```

- Web app: http://localhost:5173
- API: http://localhost:8787
- Health check: http://localhost:8787/api/health

Vite proxies `/api` and `/uploads` to the API, so the frontend runs from a single origin in development.

### Demo accounts

All seeded accounts use the password **`Password123!`**.

| Email | Founder | Startup |
| --- | --- | --- |
| `maya@ellipse.dev` | Maya Chen | Nimbus Labs |
| `arjun@ellipse.dev` | Arjun Patel | Verdant Grid |
| `lena@ellipse.dev` | Lena Fischer | Signal Health |
| `sam@ellipse.dev` | Sam Rivera | Atlas Freight |
| `noor@ellipse.dev` | Noor Haddad | SkillSpring |

The login page also includes a one-click demo-account button. New accounts can be created from `/signup`.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run the API and Vite dev server together |
| `npm run dev:web` | Vite dev server only |
| `npm run dev:api` | API with file watching |
| `npm run build` | Type-check frontend + server and build the production bundle |
| `npm run start` | Run the API and serve the built `dist/` bundle |
| `npm run db:seed` | Seed the database if it is empty |
| `npm run db:reset` | Delete the local database and reseed demo data |
| `npm run lint` | Run Oxlint |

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

For a component-by-component mapping of the UI to endpoints, services, database writes, and state transitions, see **[docs/BACKEND-DESIGN.md](docs/BACKEND-DESIGN.md)**.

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
  index.ts        Express app, security middleware, static serving
  db.ts           SQLite schema, helpers, transactions
  auth.ts         Sessions, scrypt hashing, auth middleware
  routes/         Thin controllers: auth, startups, dashboard, uploads
  services/       Domain logic: auth, startups, dashboard, uploads
  serialize.ts    DTOs: cents → amounts, owner joins, progress
  seed.ts         Deterministic demo data
  uploads/        Local upload storage (gitignored)
  data/           SQLite database (gitignored)
```

### Data model

| Table | Purpose |
| --- | --- |
| `users` | Founders and backers; scrypt password hashes, avatar, bio, role |
| `sessions` | Hashed session tokens with expiry |
| `startups` | Company profile, story fields, goal/funded cents, status, owner |
| `funding` | Individual commitments with amount, note, investor, timestamp |
| `help_requests` | Structured offers of help with contact email and status |

Money is stored in integer cents. Funding inserts and the startup total update happen in one transaction. Indexes cover status/date feeds, category, owner, funded totals, and both funding/help lookup paths.

### API

| Method | Route | Notes |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness probe |
| `POST` | `/api/auth/register` | Create account + session |
| `POST` | `/api/auth/login` | Rate-limited sign-in |
| `POST` | `/api/auth/logout` | Destroy session |
| `GET` | `/api/auth/me` | Current user |
| `GET` | `/api/startups` | Search, filters, sort, pagination |
| `GET` | `/api/startups/featured` | Top funded published startups |
| `GET` | `/api/startups/:slug` | Profile + recent backers; owner sees drafts |
| `POST` | `/api/startups` | Create a startup |
| `PATCH` | `/api/startups/:id` | Owner-only update |
| `DELETE` | `/api/startups/:id` | Owner-only delete |
| `POST` | `/api/startups/:id/fund` | Record a commitment (not your own startup) |
| `POST` | `/api/startups/:id/help` | Send a help request |
| `GET` | `/api/dashboard` | Owner stats, startups, funding, inbox, investments |
| `POST` | `/api/uploads` | Authenticated image/PDF upload |

Errors are consistent JSON: `{ "error": { "code", "message", "details?" } }`.

### Security

- HttpOnly, SameSite=Lax cookies; `Secure` automatically enabled when `NODE_ENV=production`
- scrypt password hashing with per-user salts and timing-safe comparison
- Zod schemas on every write path and query parsing on reads
- Helmet headers, `x-powered-by` disabled, request body limits, trusted proxy setting
- Global API rate limit plus a stricter auth limiter
- Ownership checks on update, delete, and draft access
- Upload MIME allowlist and 8 MB file limit
- No secrets are stored in the frontend bundle

---

## Scaling to millions of users

The repository runs on a single Node process with SQLite so it is easy to start and demo. The code is deliberately shaped so the scale path is an infrastructure migration, not a rewrite:

1. **Stateless web tier** — the Express API keeps no in-process state beyond SQLite. Move sessions to Redis, run N containers behind a load balancer, and enable autoscaling on CPU/RPS.
2. **PostgreSQL** — replace `node:sqlite` with Postgres (pgBouncer in transaction mode). The existing schema and indexes translate directly; add read replicas for explore/profile traffic and route writes to the primary.
3. **Keyset pagination + search** — switch `/api/startups` from `LIMIT/OFFSET` to cursor pagination and add a dedicated search service (Typesense, Meilisearch, or OpenSearch) for full-text and faceted discovery.
4. **Caching** — Redis for session lookups, category counts, homepage strips, and short-lived explore feeds. Add HTTP cache headers / a CDN for public profiles and marketing pages.
5. **Media** — move uploads to S3/R2, serve through a CDN, and use signed URLs for pitch decks. Run image transformations at the edge.
6. **Funding write path** — use a queue for commitments, idempotency keys, and an append-only ledger (double-entry). A real payment provider (Stripe/Adyen) replaces the demo’s instant commitments; webhooks reconcile settlements asynchronously.
7. **Read models** — materialize “trending” and category feeds; compute totals from the ledger into a `startup_stats` table or cache rather than scanning `funding` on every request.
8. **Observability** — structured logs, OpenTelemetry traces, RED/USE metrics, error tracking, and alerting on auth failures, funding spikes, and p95 latency.
9. **Operations** — infrastructure as code, blue/green deploys, automated backups and point-in-time recovery, multi-AZ Postgres, CDN edge caching, and a documented DR runbook.

---

## Notes

- The supplied Apprise screenshot and copy deck are used as the visual source of truth; branding, copy where practical, and the product story are adapted for Ellipse.
- Uploaded files and the SQLite database are gitignored and recreated automatically.
- This is a functional product demo; funding commitments are recorded in the platform and do not move real money.
