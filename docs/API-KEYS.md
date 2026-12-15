# Ellipse integration keys

The backend runs end to end with **no third-party keys**. Registration, startup
publishing, discovery, funding pledges, help requests, dashboards, uploads, and
transactional-email previews all work locally.

You only need keys when a capability moves from “demo” to “production.” This
document lists them in the order they should be added, the exact variables, and
where each one plugs into the code.

Already wired and env-gated: Resend email, Cloudflare R2 / S3 uploads, Sentry
error monitoring, and Cloudflare Turnstile. Each one stays off until its
variables are present, so the app runs without any keys.

**Resend is the first key to configure for a real launch.** New accounts must
confirm their email before publishing, funding, or requesting help. Without
Resend the outbox logs the message and marks it skipped, so nobody can receive
the verification or password-reset link.

> Never commit `.env`. Use your host’s secret manager (Render/Fly/Railway
> secrets, AWS Secrets Manager, Doppler, or 1Password Environments).

---

## Phase 1 — required before taking real users

### 1. Transactional email — Resend

Already wired through an outbox in `server/services/notification-service.ts`.
Without a key, messages are logged and marked `skipped`. Email verification and
password reset both depend on delivery: the raw tokens exist only in the email,
and the database stores just their SHA-256 hashes.

1. Create an API key: https://resend.com/api-keys.
2. Add your sending domain and publish the DNS records Resend shows (SPF, DKIM,
   and a DMARC policy). Wait for verification.
3. Set `EMAIL_FROM` to an address on that verified domain.
4. In production, set `APP_ORIGIN` to the exact public HTTPS origin. Email links
   are built as `APP_ORIGIN/verify-email?token=...` and
   `APP_ORIGIN/reset-password?token=...`.

| Variable | Notes |
| --- | --- |
| `RESEND_API_KEY=re_...` | server only |
| `EMAIL_FROM=Ellipse <hello@ellipse.io>` | domain must be verified in Resend |

Test both flows after configuring: sign up, click the verification link, sign
out, request a password reset, use the link, and confirm the old session is
revoked. Verification links last 24 hours; reset links last 30 minutes and are
single-use.

Alternatives: Postmark (best deliverability), Amazon SES (cheapest at scale),
SendGrid. Keep the outbox interface if you switch providers.

### 2. Payments — Stripe (global) or Razorpay (India-first)

This is the key that turns funding pledges into money. Today a funding
commitment is a recorded pledge; no money moves. Real funding needs a payment
provider, a webhook, and a ledger state machine (`pending → settled | failed`).

| Variable | Where |
| --- | --- |
| `PAYMENTS_PROVIDER=stripe` | `server/config.ts` |
| `STRIPE_SECRET_KEY=sk_live_...` | server only |
| `STRIPE_WEBHOOK_SECRET=whsec_...` | webhook signature verification |
| `VITE_STRIPE_PUBLISHABLE_KEY=pk_live_...` | frontend only |

**Integration seam:** add `server/services/payment-service.ts`, a
`POST /api/startups/:id/fund/intent` route, and
`POST /api/webhooks/stripe` (raw body, signature check, idempotent event table).
On `payment_intent.succeeded`, insert the `funding` row and update
`startups.funded_cents` in the same transaction that already exists in
`recordFunding()`. Set `funding.status` to `settled`.

**Choose Razorpay instead** if the company is India-first:
`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
Razorpay supports UPI, cards, and netbanking better for Indian backers.

### 3. Object storage — Cloudflare R2 (recommended) or AWS S3

**Wired:** `server/services/storage-service.ts` writes to R2/S3 when all five
values are set, otherwise to local `server/uploads`. The API still validates the
MIME type, magic bytes, and 8 MB limit before any bytes leave the process.

1. Cloudflare dashboard → **R2** → **Create bucket** (for example
   `ellipse-uploads`).
2. **Manage R2 API Tokens** → **Create API token** with *Object Read & Write*
   limited to that bucket. Copy the access key id and secret (shown once).
3. Bucket → **Settings** → **Public access** → connect a **custom domain** such
   as `cdn.ellipse.io`. The `r2.dev` URL is rate-limited and not for production.
4. Paste the values into `.env` (or your host’s secret manager) and restart.

| Variable | Notes |
| --- | --- |
| `S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com` | R2 endpoint, no bucket in the path |
| `S3_REGION=auto` | required by R2; use the real region for AWS S3 |
| `S3_BUCKET=ellipse-uploads` | bucket name |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | R2 API token |
| `S3_FORCE_PATH_STYLE=true` | R2 uses path-style; set `false` for AWS S3 |
| `CDN_BASE_URL=https://cdn.ellipse.io` | public origin for returned URLs |

Uploads are server-side `PutObjectCommand` calls, so the bucket needs **no CORS
policy** for the web app. Objects are written under `uploads/YYYY/MM/` with
immutable cache headers. Pitch decks are served as attachments.

A partial configuration logs a startup warning and keeps using local disk rather
than silently splitting files between backends.

### 4. Error monitoring — Sentry

**Wired:** `server/instrument.ts` initialises `server/monitoring.ts` before
Express loads; unhandled 5xx errors, rejected promises, and crashes are captured
with request id, method, path, and user id. The frontend lazily loads
`@sentry/react` only when a DSN exists, so anonymous visitors download no
monitoring code. The production CSP already allows Sentry ingest.

1. Create an organisation at https://sentry.io/signup/.
2. Create a **Node.js / Express** project for the API and a **React** project
   for the browser. They can live in the same organisation.
3. Open each project → **Settings → Client Keys (DSN)** and copy the DSN.
4. Add both DSNs, then rebuild the frontend so Vite bakes in the public one.

| Variable | Notes |
| --- | --- |
| `SENTRY_DSN=https://...` | server only |
| `SENTRY_ENVIRONMENT=production` | defaults to `NODE_ENV` |
| `SENTRY_TRACES_SAMPLE_RATE=0.1` | 0–1; start at 10% |
| `VITE_SENTRY_DSN=https://...` | public browser DSN |
| `VITE_SENTRY_ENVIRONMENT=production` | defaults to the Vite mode |
| `VITE_SENTRY_TRACES_SAMPLE_RATE=0.1` | 0–1 |

Sentry events never include request bodies, cookies, or passwords. Do not enable
`sendDefaultPii`. `flushMonitoring()` drains queued events during graceful
shutdown (2 s cap) so a deploy does not drop the final errors.

### 5. Bot protection — Cloudflare Turnstile

**Wired:** the server verifies tokens for registration, login, funding
commitments, and help requests via `server/services/turnstile-service.ts`. The
widget lives in `src/components/ui/Turnstile.tsx`. Missing tokens return
`CAPTCHA_REQUIRED`, rejected tokens `CAPTCHA_FAILED`, and a Cloudflare outage
fails closed with `CAPTCHA_UNAVAILABLE` (503) instead of letting traffic through.
IP rate limits remain the first line of defence.

1. Cloudflare dashboard → **Turnstile** → **Add site**.
2. Add hostnames: `localhost` for development, plus `ellipse.io` and
   `www.ellipse.io` for production. Widget mode **Managed** is a good default.
3. Copy the **Site Key** and **Secret Key**.

| Variable | Notes |
| --- | --- |
| `TURNSTILE_SECRET_KEY=...` | server verification |
| `VITE_TURNSTILE_SITE_KEY=...` | public widget key |

Set both or neither. If the secret is set without the site key, the server will
demand a token that no widget can produce. For local testing, Cloudflare’s
always-pass keys are:

```
VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA
TURNSTILE_SECRET_KEY=1x000000000000000000000000000000AA
```

Never use test keys in production. Turnstile tokens are single-use; the UI
resets the widget after any failed submit.

### 6. Domain, DNS, and TLS

Not an API key, but required: buy `ellipse.io` (or similar), point DNS at your
host, terminate TLS, set `APP_ORIGIN=https://ellipse.io`, and turn on HSTS at
the edge. The app already sets a strict CSP and secure cookies in production.

---

## Phase 2 — add when traffic grows

| Capability | Recommended | Variables | Seam |
| --- | --- | --- | --- |
| Shared cache / rate limits / sessions | Upstash Redis | `REDIS_URL` | replace in-memory limiters and `sessions` table |
| Full-text search | Typesense Cloud or Algolia | `TYPESENSE_HOST`, `TYPESENSE_API_KEY` | `/api/startups` query in `startup-service.ts` |
| Product analytics | PostHog | `POSTHOG_API_KEY`, `VITE_POSTHOG_KEY` | client events + server funnels |
| OAuth sign-in | Google + GitHub | `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET` | add `server/routes/oauth.ts`; callback `/api/auth/oauth/:provider/callback` |
| Image transforms | Cloudflare Images or Cloudinary | `CLOUDINARY_URL` | logo/cover variants after upload |
| SMS / phone verification | Twilio | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` | optional 2FA and investor verification |
| Push notifications | Firebase / APNs | `FCM_SERVICE_ACCOUNT_JSON` | mobile app only |
| Support inbox | Intercom or Crisp | `INTERCOM_TOKEN` | help widget |

---

## Phase 3 — required for real investment flows

| Capability | Recommended | Variables |
| --- | --- | --- |
| Investor KYC/AML | Persona or Stripe Identity | `PERSONA_API_KEY` / Stripe Identity |
| Accredited-investor checks | Parallel Markets | `PARALLEL_API_KEY` |
| E-signature for SAFEs/notes | DocuSign or Dropbox Sign | `DOCUSIGN_INTEGRATION_KEY`, `DOCUSIGN_SECRET_KEY` |
| Sanctions / adverse media | ComplyAdvantage or Middesk | `COMPLYADVANTAGE_API_KEY` |
| Cap-table sync | Carta or AngelList | partner credentials |
| Tax reporting | Stripe Tax or Avalara | `AVALARA_API_KEY` |

Do not accept real investment money until KYC, securities counsel, and the
payment ledger state machine are in place. The current funding flow is a
product demo, not an offer of securities.

---

## Optional AI features

| Feature | Provider | Variable |
| --- | --- | --- |
| Pitch summarisation / matching | OpenAI | `OPENAI_API_KEY` |
| Long-context diligence | Anthropic | `ANTHROPIC_API_KEY` |
| Embeddings for semantic search | OpenAI or Cohere | `OPENAI_API_KEY` / `COHERE_API_KEY` |

These are not needed for the core product. When added, keep calls server-side,
cache results, and never send private pitch-deck contents without consent.

---

## Recommended launch stack

If you want the shortest path to a real launch:

1. **Resend** — verification, password reset, funding, and help emails. This is
   required before accepting signups because publishing is gated on verification.
2. **Stripe** (or Razorpay for India) — money.
3. **Cloudflare R2** — logos, covers, pitch decks.
4. **Sentry** — errors before users report them.
5. **Cloudflare Turnstile** — stop signup and pledge abuse.
6. **Upstash Redis** — shared rate limits once you run more than one instance.

Everything else can wait until the corresponding feature is actually used.

## Where secrets are read

Only `server/config.ts` reads environment variables. The frontend receives
public values exclusively through `VITE_*` variables at build time. Server
secrets never enter the client bundle.
