# Ellipse integration keys

The backend runs end to end with **no third-party keys**. Registration, startup
publishing, discovery, funding pledges, help requests, dashboards, uploads, and
transactional-email previews all work locally.

You only need keys when a capability moves from “demo” to “production.” This
document lists them in the order they should be added, the exact variables, and
where each one plugs into the code.

Already wired and env-gated: Resend email, Supabase Storage uploads, Stripe
Checkout payments, Sentry-compatible error monitoring (GlitchTip or Sentry),
and Cloudflare Turnstile. Each one stays off until its variables are
present, so the app runs without any keys.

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

### 2. Payments — Stripe Checkout (wired)

**Wired:** `server/services/payment-service.ts` creates a hosted Checkout
Session from a server-side `pending` funding row and settles it only when
the signed `POST /api/webhooks/stripe` webhook arrives. Events are recorded
in `payment_events` (primary key = Stripe event id) inside the same
transaction that marks the row `settled` and increments
`startups.funded_cents`, so Stripe retries can never double-credit. The
browser redirect after payment proves nothing and is never trusted.
`PAYMENTS_PROVIDER=manual` (the default) keeps recorded pledges with no
money movement; Stripe activates only when **both** secrets are set.

| Variable | Where |
| --- | --- |
| `PAYMENTS_PROVIDER=stripe` | `server/config.ts` |
| `STRIPE_SECRET_KEY=sk_test_...` / `sk_live_...` | server only |
| `STRIPE_WEBHOOK_SECRET=whsec_...` | webhook signature verification |
| `VITE_STRIPE_PUBLISHABLE_KEY=pk_...` | frontend only; not needed for Checkout redirects |

**Dashboard step (required):** Stripe Dashboard → Developers → Webhooks →
Add endpoint `https://<your-domain>/api/webhooks/stripe`, events
`checkout.session.completed` and `checkout.session.expired`. Copy the
signing secret (`whsec_...`) into `.env`. For local development use the
Stripe CLI: `stripe listen --forward-to localhost:8787/api/webhooks/stripe`
and copy the `whsec_` it prints. Test mode (`sk_test_...`) is enough to
demo; go live only with live keys.

Currencies USD/EUR/GBP/INR are all two-decimal in Stripe, matching the
integer-cents storage.

**Choose Razorpay instead** if the company is India-first:
`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
Razorpay supports UPI, cards, and netbanking better for Indian backers.

### 3. Object storage — Supabase Storage (private bucket)

**Wired:** `server/services/storage-service.ts` writes to Supabase Storage
when `SUPABASE_URL` + `SUPABASE_SECRET_KEY` are set, otherwise to local
`server/uploads`. SQLite stays the primary database; it stores only the
object key (inside the returned `/api/files/uploads/YYYY/MM/<uuid>.<ext>`
path), never a signed URL. The bucket is **private**:
`GET /api/files/<key>` validates the generated key shape and redirects to a
fresh five-minute signed URL minted per request (PDF pitch decks require a
signed-in user; images use unguessable UUID keys because they are branding
assets on public startup pages). Deletion is owner-only via the `uploads`
table. The API validates MIME type, magic bytes, and `MAX_UPLOAD_SIZE_MB`
before any bytes leave the process.

1. Supabase dashboard → **Storage** → **New bucket** (for example
   `ellipse-uploads`) with **Public bucket OFF**.
2. **Project Settings → API** → copy the Project URL and the secret /
   service-role key (`sb_secret_...` or the legacy `service_role` JWT).
   Server-only: never through a `VITE_*` variable.
3. Paste the values into `.env` (or your host’s secret manager) and restart.

| Variable | Notes |
| --- | --- |
| `SUPABASE_URL=https://<project-ref>.supabase.co` | project URL |
| `SUPABASE_SECRET_KEY=sb_secret_...` | server-only secret key |
| `SUPABASE_STORAGE_BUCKET=ellipse-uploads` | must match the created bucket |
| `MAX_UPLOAD_SIZE_MB=5` | upload size cap (also enforced by multer) |

A partial configuration logs a startup warning and keeps using local disk rather
than silently splitting files between backends.

### 4. Error monitoring — GlitchTip (Sentry-compatible)

**Wired:** `server/instrument.ts` initialises `server/monitoring.ts` before
Express loads; unhandled 5xx errors, rejected promises, and crashes are captured
with request id, method, path, and user id. The frontend lazily loads
`@sentry/react` only when a DSN exists, so anonymous visitors download no
monitoring code. Events are scrubbed before sending (cookies, headers,
request bodies, and credential-shaped keys/query params are stripped).
Normal validation/4xx errors are not reported as crashes.

1. Create a GlitchTip account (hosted at glitchtip.com, or self-hosted).
2. Create a **Node** project for the API and a **Browser/React** project for
   the web app — separate projects, separate DSNs.
3. Open each project → **Settings → Client Keys (DSN)** and copy the DSN.
4. Add both DSNs, then rebuild the frontend so Vite bakes in the public one.

| Variable | Notes |
| --- | --- |
| `SENTRY_DSN=https://...` | server GlitchTip project DSN |
| `SENTRY_ENVIRONMENT=production` | defaults to `NODE_ENV` |
| `SENTRY_TRACES_SAMPLE_RATE=0` | 0–1; keep 0 on free tiers |
| `VITE_SENTRY_DSN=https://...` | public browser DSN |
| `VITE_SENTRY_ENVIRONMENT=production` | defaults to the Vite mode |
| `VITE_SENTRY_TRACES_SAMPLE_RATE=0` | 0–1; keep 0 on free tiers |

`flushMonitoring()` drains queued events during graceful shutdown (2 s cap)
so a deploy does not drop the final errors. The same variables work
unchanged if you use Sentry instead of GlitchTip.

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
| `TURNSTILE_ALLOWED_HOSTNAMES=localhost` | comma-separated; the reported hostname must be in this list (add your production domain when live) |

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
2. **Stripe** — hosted Checkout + signed webhooks (wired; needs the webhook
   endpoint registered in the dashboard).
3. **Supabase Storage** — logos, covers, pitch decks in a private bucket.
4. **GlitchTip** — errors before users report them.
5. **Cloudflare Turnstile** — stop signup and pledge abuse.
6. **Upstash Redis** — shared rate limits once you run more than one instance.

Everything else can wait until the corresponding feature is actually used.

## Where secrets are read

Only `server/config.ts` reads environment variables. The frontend receives
public values exclusively through `VITE_*` variables at build time. Server
secrets never enter the client bundle.
