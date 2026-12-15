# Deploying Ellipse

Ellipse is a long-running Node.js process with a SQLite database and local
upload fallback. It is **not** a serverless app: Vercel, Netlify Functions, and
similar platforms give you a read-only or ephemeral filesystem, so the database
disappears on every deploy and sessions cannot persist.

Use a host that gives you:

1. Node.js **24+** (required by `node:sqlite` and native TypeScript).
2. A **persistent disk/volume** mounted at a stable path.
3. HTTPS at the edge (Secure cookies are enabled in production).
4. A reverse proxy that sets `X-Forwarded-For` if you set `TRUST_PROXY=1`.

Render, Fly.io, Railway, a VPS, or Docker with a named volume all work.

---

## Required environment

| Variable | Production value |
| --- | --- |
| `NODE_ENV` | `production` |
| `APP_ORIGIN` | `https://your-domain.com` — exact browser origin |
| `APP_ORIGINS` | optional extra origins, comma-separated |
| `PORT` | `8787` |
| `HOST` | `0.0.0.0` in containers; `127.0.0.1` for local dev |
| `DATABASE_PATH` | absolute path on the persistent volume, e.g. `/data/ellipse.db` |
| `UPLOAD_DIR` | absolute path on the volume, e.g. `/data/uploads` |
| `TRUST_PROXY` | `0` direct, `1` behind exactly one trusted proxy |
| `SEED_DEMO_DATA` | `false`; production refuses to boot when `true` |
| `DEMO_MODE` | `false`; production refuses to boot when `true` |
| `APP_VERSION` | release identifier |

`APP_ORIGIN` is mandatory in production. It must match the browser's exact
origin including scheme and port. If it does not, every login POST is rejected
with `403 ORIGIN_NOT_ALLOWED` and the server logs `origin_rejected` with the
allowed list.

---

## Docker (SQLite on a named volume)

```bash
docker build -t ellipse \
  --build-arg VITE_TURNSTILE_SITE_KEY=your-site-key \
  --build-arg VITE_SENTRY_DSN=https://public@o0.ingest.sentry.io/0 \
  .

docker volume create ellipse-data

docker run -d --name ellipse \
  -p 8787:8787 \
  -e NODE_ENV=production \
  -e APP_ORIGIN=https://your-domain.com \
  -e DATABASE_PATH=/data/ellipse.db \
  -e UPLOAD_DIR=/data/uploads \
  -e TRUST_PROXY=0 \
  -e RESEND_API_KEY=re_your_key \
  -e EMAIL_FROM='Ellipse <hello@your-domain>' \
  -e TURNSTILE_SECRET_KEY=your-secret-key \
  -e SENTRY_DSN=https://public@o0.ingest.sentry.io/0 \
  -v ellipse-data:/data \
  --restart unless-stopped \
  ellipse
```

The entrypoint starts as root only to claim a root-owned named volume, then
drops to the `node` user before running the app. If you start the container with
`--user node`, the chown step is skipped; the volume must already be writable by
uid 1000.

`VITE_*` values are compiled into the browser bundle at build time, so changing
them requires rebuilding the image. Server values (`TURNSTILE_SECRET_KEY`,
`SENTRY_DSN`, S3 keys) are read at runtime. If the Turnstile secret is set but
the site key was not passed to the build, every form fails with
`CAPTCHA_REQUIRED` by design.

The image already sets `DATABASE_PATH=/data/ellipse.db` and
`UPLOAD_DIR=/data/uploads`; the volume is the important part. Without
`-v ellipse-data:/data`, the database is recreated on every container replace.

Check readiness:

```bash
curl https://your-domain.com/api/health/ready
```

It must return `"database": true` and `"writable": true`. `writable` proves the
volume is not read-only and has space for sessions and new accounts.

---

## Railway (recommended)

Railway runs the included Dockerfile and is the least ambiguous host for a
single Node process with a volume.

1. **Create the service.** New Project → Deploy from GitHub →
   `Pradumnsaindane/Ellipse.io`, branch `main`. Railway detects the root
   `Dockerfile`. The first build may fail; production deliberately refuses to
   boot without `APP_ORIGIN` and a writable volume, so finish the next steps and
   redeploy.
2. **Add a volume.** Service → **Data** → **Add Volume**, mount path `/data`.
   One volume is required: the SQLite file and uploads live there. Railway allows
   one volume per service and disallows replicas with a volume, which matches the
   single-writer SQLite design.
3. **Generate the domain.** Service → **Settings → Networking → Generate
   Domain**. Copy the exact `https://` origin; it is the value for `APP_ORIGIN`.
   Add a custom domain here too and use that origin instead.
4. **Set service variables.**

   | Variable | Value |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `APP_ORIGIN` | `https://<the exact Railway or custom domain>` |
   | `DATABASE_PATH` | `/data/ellipse.db` |
   | `UPLOAD_DIR` | `/data/uploads` |
   | `TRUST_PROXY` | `1` (Railway is exactly one proxy hop) |
   | `SEED_DEMO_DATA` | `false` |
   | `DEMO_MODE` | `false` |
   | `RESEND_API_KEY` | `re_...` |
   | `EMAIL_FROM` | `Ellipse <hello@your-domain>` (verified in Resend) |
   | `TURNSTILE_SECRET_KEY` | server secret |
   | `VITE_TURNSTILE_SITE_KEY` | public site key; baked in at build time |
   | `SENTRY_DSN` | server DSN |
   | `VITE_SENTRY_DSN` | public browser DSN; baked in at build time |
   | `S3_*` / `CDN_BASE_URL` | R2/S3 storage, or omit for the local volume |

   Railway injects service variables as Docker build args when the Dockerfile
   declares them. `VITE_TURNSTILE_SITE_KEY`, `VITE_SENTRY_DSN`, and
   `VITE_SENTRY_ENVIRONMENT` are declared in the build stage, so changing one
   requires a redeploy (a rebuild), not just a restart.
5. **Healthcheck.** Set the deploy healthcheck path to `/api/health/ready` and
   the timeout to at least 120 seconds. The response must contain
   `"database": true` and `"writable": true`.
6. **Redeploy.** Confirm the deploy succeeds and the healthcheck is green. Then
   open `/signup` and create the first real account. The schema migrates
   automatically on boot. With `SEED_DEMO_DATA=false`, there are no demo users.
7. **Verify email.** Sign up, open the Resend-delivered link, and confirm
   `/api/auth/me` reports `"emailVerified": true`. Publishing, funding, and help
   stay blocked until this succeeds.

### Railway volume ownership

Railway mounts a new volume owned by root. The image deliberately starts as root
just long enough for `docker-entrypoint.sh` to `chown` the mount, then it uses
`gosu` to run the Node process as the unprivileged `node` user. Do **not** set
`RAILWAY_RUN_UID=0`; that would keep the application itself running as root.

### Railway limits to respect

- Keep exactly one replica. Two processes writing one SQLite file is unsupported.
- Deploys with a volume briefly stop the old container; expect a short health
  check blip, not zero-downtime rolling deploys.
- The default Hobby volume is 5 GB. Uploads are capped per account, but monitor
  usage or move media to R2 before raising the limit.
- Enable Railway volume backups, or run `sqlite3 .backup` over `railway ssh`.

---

## Render (Docker Web Service + persistent disk) — selected platform

> **Preparation vs. deployment:** everything in this section is preparation.
> The repository contains a `render.yaml` Blueprint and a Render-ready
> `Dockerfile`, but nothing is deployed until you explicitly create the
> service from the Blueprint (or manually) in the Render dashboard and
> trigger the first deploy. Review first with `git diff` (see the audit
> report); do not apply the Blueprint to a production account by accident.

### How the app runs on Render

- **Runtime:** Docker web service built from the repo `Dockerfile`
  (multi-stage; devDependencies are used only in the build stage).
- **Startup:** the image entrypoint drops root via `gosu`, then runs
  `node scripts/start-prod.mjs`, which guarantees `NODE_ENV=production`
  before any app code loads and refuses conflicting values. Never bypass
  it with bare `npm start` (defaults to development).
- **Binding:** the app listens on `0.0.0.0:$PORT`. Render injects `PORT` at
  runtime; do not set `PORT` in the dashboard. The image default `8787` is
  only for local `docker run`.
- **Health check:** Render’s health check path is `/api/health/ready`
  (verifies the database answers and can take a write lock). The payload is
  intentionally minimal — no configuration or secrets are exposed. The
  `HEALTHCHECK` in the Dockerfile is ignored by Render and harmless.
- **Shutdown:** Render sends `SIGTERM`; the app drains HTTP, closes SQLite,
  and flushes queued monitoring events before exiting.

### Create the service

Option A — Blueprint (recommended): Render dashboard → **New +** →
**Blueprint**, point it at this repo. Render reads `render.yaml` (Docker
runtime, disk, health check path, env var *names*) and prompts for every
`sync: false` value. No secret values live in `render.yaml` or git.

Option B — manual Web Service: **New + → Web Service**, choose Docker,
Dockerfile path `./Dockerfile`, then apply the disk and env settings below
by hand. (Do not choose a static site or native Node runtime for this app:
it is a stateful server with SQLite on disk.)

### Persistent disk (required)

Attach a persistent disk mounted at **`/data`** (Blueprint: `ellipse-data`).
Persistent disks require a paid instance type and a single instance —
which matches the single-writer SQLite design; do not add replicas.

- `DATABASE_PATH=/data/ellipse.db` — SQLite file; its `-wal`/`-shm`
  siblings live beside it on the same disk, as WAL mode requires.
- `UPLOAD_DIR=/data/uploads` — used only when Supabase Storage is not
  configured; on the disk it persists across redeploys and restarts.
- The entrypoint fixes volume ownership for the unprivileged `node` user
  on first boot. If readiness reports `writable: false`, check disk mount
  and ownership before anything else.
- Container restarts, redeploys, and image rebuilds never delete `/data`.
  Only an explicit destructive operation (guarded, see below) or deleting
  the disk itself removes data.

### Environment variables

Set these in the Render dashboard (Blueprint prompts for the `sync: false`
ones). Production validation refuses to boot on missing/mismatched
*required* combinations — see `server/config.ts`.

| Variable | When | Notes |
| --- | --- | --- |
| `APP_ORIGIN` | **Required** | Exact public `https://` origin (generated `*.onrender.com` name or custom domain). Boot refuses without it. |
| `RESEND_API_KEY`, `EMAIL_FROM` | **Required** | Transactional email; account verification and password reset depend on it. `EMAIL_FROM` must be on a Resend-verified domain. |
| `NODE_ENV=production` | Set by image + Blueprint | The launcher enforces it regardless. |
| `TRUST_PROXY=1` | Render | Exactly one platform proxy hop. |
| `DATABASE_PATH`, `UPLOAD_DIR` | Set to `/data/...` | Already image defaults; listed in Blueprint for clarity. |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_STORAGE_BUCKET` | Conditional | All three together, or none (local disk). Partial ⇒ boot refusal. Server-only secret. |
| `TURNSTILE_SECRET_KEY` + `VITE_TURNSTILE_SITE_KEY` + `TURNSTILE_ALLOWED_HOSTNAMES` | Conditional | Secret and site key together, plus your production hostname(s) in the allowlist; or leave both keys unset. |
| `SENTRY_DSN` | Optional (warns if unset) | Backend GlitchTip/Sentry DSN, runtime. |
| `PAYMENTS_PROVIDER`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Optional | Defaults to manual pledges. For Stripe: provider + both secrets, then register `https://<domain>/api/webhooks/stripe` in Stripe (events `checkout.session.completed`, `checkout.session.expired`). |
| `VITE_SENTRY_DSN` | **Build-time** | Baked into the frontend bundle when the Docker image builds. Must exist at build time; changing it needs a rebuild/redeploy, not a restart. |
| `SESSION_DAYS`, `LOG_LEVEL`, `MAX_UPLOAD_SIZE_MB`, `SENTRY_TRACES_SAMPLE_RATE`, … | Optional | Sensible code defaults; see `.env.example`. |

Never commit real values: `.env` is git-ignored and excluded from the
Docker build context, and `render.yaml` contains names only. Do **not** set
`DEMO_MODE=true` or `SEED_DEMO_DATA=true` (production refuses to boot), and
do not set `PORT` (Render injects it).

### First boot and verification

1. Deploy. On first boot against an empty disk the schema is created and
   migrated automatically — no demo accounts, no destructive migration.
2. Wait for the health check to pass, open `/signup`, create the first real
   account, and complete email verification.
3. **Persistence check:** restart the service from the dashboard, sign in
   again. If the same account and data come back, `/data` is truly
   persistent; if not, the disk mount is wrong.
4. If you add a custom domain afterward, update `APP_ORIGIN` to the exact
   new origin, add that hostname to `TURNSTILE_ALLOWED_HOSTNAMES`, and
   update the Stripe webhook URL — then redeploy/restart.
5. Keep exactly one instance running. Two processes writing one SQLite
   file is unsupported.

### Rollback considerations

- **Code rollback:** Render dashboard → service → **Events/Deploys** →
  roll back to the previous deploy. This swaps the container image only;
  the `/data` disk is untouched, so application data survives a rollback.
- **Schema:** migrations are additive and run automatically at boot, so
  rolling back code across a migration is normally safe. There is no
  down-migration; if a future migration ever changed semantics, restore
  the database from backup (below) as part of the rollback.
- **Config rollback:** env var changes apply on the next deploy/restart.
  Keep a record of production values in your secret manager (never in
  git) so a bad change can be reverted exactly.
- Expect a brief interruption during deploys/rollbacks while instances
  swap; the disk-backed single instance cannot do zero-downtime rolling
  deploys.

### Other Docker hosts (non-Render)

The same image works on Fly.io or a VM: build the `Dockerfile`, mount a
persistent volume at `/data`, inject `PORT`, bind `0.0.0.0`, set
`TRUST_PROXY=1` only behind exactly one proxy, and start via the image
CMD (`scripts/start-prod.mjs`). If a volume is root-owned, give it to uid
`1000` (the container's `node` user) or the entrypoint will fix ownership
on boot when started as root.

---

## Login troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Login returns `403 ORIGIN_NOT_ALLOWED` | `APP_ORIGIN` does not match the browser URL | Set the exact `https://` origin and restart |
| Login succeeds but the next request is anonymous | Cookie rejected: production over HTTP, or proxy strips `Set-Cookie` | Terminate TLS; keep `Secure` cookies enabled |
| Rate limit hits everyone at once | `TRUST_PROXY=0` behind a proxy | Set `TRUST_PROXY=1` (and only then) |
| Rate limits can be bypassed | `TRUST_PROXY=1` without a proxy | Set `TRUST_PROXY=0` |
| `Cannot open the SQLite database` | Read-only/serverless filesystem or missing volume | Mount a persistent writable disk at `DATABASE_PATH` |
| Database is empty after deploy | Ephemeral container filesystem | Mount the volume and keep `DATABASE_PATH` inside it |
| `CAPTCHA_REQUIRED` on login | `TURNSTILE_SECRET_KEY` set but the site key was missing at build time | Set both keys, rebuild the frontend |
| `CAPTCHA_UNAVAILABLE` | Cloudflare unreachable from the server | Retry; verification fails closed by design |
| All users share one account | `DEMO_MODE=true` (development only) | Set `DEMO_MODE=false`; production refuses to boot otherwise |
| `403 EMAIL_NOT_VERIFIED` | The account has not confirmed its address | Open the emailed link, or use **Resend email** in the header |
| No verification or reset email | `RESEND_API_KEY` missing, `EMAIL_FROM` domain unverified, or delivery in spam | Check `email_dev_preview` / `email_delivery_failed` logs, verify the domain in Resend |
| Reset link expired or already used | Tokens are single-use and last 30 minutes | Request a new link from `/forgot-password` |

---

## Backups (independent of the persistent disk)

A backup that only exists on `/data` does not survive disk loss, so backups
must be copied **off the Render disk** to independent storage (for example a
private Supabase Storage bucket, your own machine, or object storage),
with retention you control. Back up at least daily once real users exist,
and test a restore before launch.

SQLite in WAL mode is safe to back up online with the SQLite backup command
(use the backup API — never `cp` the live `.db`/`-wal` files separately):

```bash
# in the service shell (dashboard → Shell), or any host with the disk mounted:
sqlite3 /data/ellipse.db ".backup '/data/backup-$(date +%F-%H%M).db'"
```

Then copy the backup off the disk and verify it opens
(`sqlite3 backup.db "PRAGMA integrity_check;"`).

**Restore procedure:**

1. Stop the service (dashboard → manual deploy/suspend controls) so nothing
   writes during the restore.
2. Replace `/data/ellipse.db` with the backup file and delete any stale
   `/data/ellipse.db-wal` and `/data/ellipse.db-shm` beside it.
3. Start the service; boot migrates the schema forward if needed.
4. Verify `/api/health/ready`, sign in, and confirm recent data is present.

At larger scale, move the schema to PostgreSQL and uploads to Supabase
Storage as described in `docs/BACKEND-DESIGN.md`; the service boundaries
stay the same.

---

## Security checklist before real users

- `NODE_ENV=production`, HTTPS everywhere, correct `APP_ORIGIN`.
- `DEMO_MODE=false` and `SEED_DEMO_DATA=false`.
- Email verification is required by default. `EMAIL_VERIFICATION_REQUIRED=false`
  temporarily lets unverified accounts publish, fund, and request help (the
  reminder banner still shows; accounts are *not* marked verified). Use it
  only while email delivery is being repaired, heed the loud startup
  warning, and restore `true` (or unset it) once Resend delivery works —
  the three gated routes re-block unverified accounts immediately.
- Do not seed demo accounts; production refuses `SEED_DEMO_DATA=true`.
- Never run `npm run db:seed:force` or `npm run db:reset` against production
  casually; both delete real users and startups. The scripts enforce this:
  in production they refuse to start (before opening the database) unless
  `ELLIPSE_DESTRUCTIVE_OVERRIDE` is set to the exact operation name
  (`seed-force` or `db-reset` respectively). `db:reset` deletes only the
  configured `DATABASE_PATH` file; in production an approved reset recreates
  the schema with no demo accounts.
- Keep one application replica. SQLite does not share state between instances;
  move to Postgres before scaling horizontally.
- Configure **Resend** before launch. New accounts cannot verify their email or
  reset a password without it; publishing and funding are gated on verification.
- Verify SPF, DKIM, and DMARC for `EMAIL_FROM`; test both the verification and
  password-reset emails end to end.
- Add the remaining provider keys in `docs/API-KEYS.md` (Supabase Storage, GlitchTip, Turnstile, Stripe).
- Keep `.env` out of git and use the host's secret manager.
- Put a reverse proxy / WAF in front and set `TRUST_PROXY` correctly.
- Back up the SQLite volume daily.
