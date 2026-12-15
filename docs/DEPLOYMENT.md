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

## Render / Fly.io / other Docker hosts

1. Create a **Web Service**, not a static site or serverless function.
2. Build command: `npm ci --include=dev && npm run build`. `--include=dev` is
   required because hosts often set `NODE_ENV=production`, which would otherwise
   skip `vite` and `tsc`.
3. Start command: `npm start` (runs `node server/index.ts`).
4. Attach a persistent disk/volume and mount it at `/data`.
5. Set `DATABASE_PATH=/data/ellipse.db`, `UPLOAD_DIR=/data/uploads`.
6. Set `APP_ORIGIN=https://<your-service-domain>` exactly.
7. Set `TRUST_PROXY=1` on Render/Fly because they put one proxy in front of the
   process. Set it to `0` if clients connect directly.

On first boot the schema is created automatically. With
`SEED_DEMO_DATA=false` the users table is empty: open `/signup` and create the
first real account. Do not seed demo accounts into a production database.

Fly.io and some volume mounts are owned by root. If readiness reports
`writable: false` or the process logs `Cannot open the SQLite database`, give the
mounted volume to uid `1000` (the container's `node` user) or configure the
volume to mount with that ownership. For Fly:

```bash
fly ssh console -C "chown -R 1000:1000 /data"
```

After the first successful sign-in, restart the service and load `/api/auth/me`
again. If the same user comes back, the volume and sessions are actually
persistent. If not, the database is on an ephemeral filesystem.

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

## Backups

SQLite in WAL mode is safe to back up online with the SQLite backup command:

```bash
sqlite3 /data/ellipse.db ".backup '/data/backup-$(date +%F).db'"
```

Copy backups off the volume. Test a restore before launch. For millions of
users, move the schema to PostgreSQL and the uploads to R2/S3 as described in
`docs/BACKEND-DESIGN.md`; the service boundaries stay the same.

---

## Security checklist before real users

- `NODE_ENV=production`, HTTPS everywhere, correct `APP_ORIGIN`.
- `DEMO_MODE=false` and `SEED_DEMO_DATA=false`.
- Do not seed demo accounts; production refuses `SEED_DEMO_DATA=true`.
- Never run `npm run db:seed:force` or `npm run db:reset` against production;
  both delete real users and startups.
- Keep one application replica. SQLite does not share state between instances;
  move to Postgres before scaling horizontally.
- Configure **Resend** before launch. New accounts cannot verify their email or
  reset a password without it; publishing and funding are gated on verification.
- Verify SPF, DKIM, and DMARC for `EMAIL_FROM`; test both the verification and
  password-reset emails end to end.
- Add the remaining provider keys in `docs/API-KEYS.md` (R2, Sentry, Turnstile).
- Keep `.env` out of git and use the host's secret manager.
- Put a reverse proxy / WAF in front and set `TRUST_PROXY` correctly.
- Back up the SQLite volume daily.
