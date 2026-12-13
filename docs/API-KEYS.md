# Ellipse integration keys

The backend runs end to end with **no third-party keys**. Registration, startup
publishing, discovery, funding pledges, help requests, dashboards, uploads, and
transactional-email previews all work locally.

You only need keys when a capability moves from “demo” to “production.” This
document lists them in the order they should be added, the exact variables, and
where each one plugs into the code.

> Never commit `.env`. Use your host’s secret manager (Render/Fly/Railway
> secrets, AWS Secrets Manager, Doppler, or 1Password Environments).

---

## Phase 1 — required before taking real users

### 1. Payments — Stripe (global) or Razorpay (India-first)

This is the most important key. Today a funding commitment is a recorded pledge;
no money moves. Real funding needs a payment provider, a webhook, and a ledger
state machine (`pending → settled | failed`).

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

### 2. Transactional email — Resend

Already wired through an outbox in `server/services/notification-service.ts`.
Without a key, messages are logged and marked `skipped`.

| Variable | Notes |
| --- | --- |
| `RESEND_API_KEY=re_...` | https://resend.com/api-keys |
| `EMAIL_FROM=Ellipse <hello@ellipse.io>` | domain must be verified in Resend |

Verify SPF, DKIM, and DMARC for the sending domain before launch. Alternatives:
Postmark (best deliverability), Amazon SES (cheapest at scale), SendGrid.

### 3. Object storage — Cloudflare R2 (recommended) or AWS S3

Local `server/uploads` is fine for development but does not survive container
restarts and cannot be shared across instances.

| Variable | Notes |
| --- | --- |
| `S3_ENDPOINT=https://<account>.r2.cloudflarestorage.com` | R2 endpoint |
| `S3_BUCKET=ellipse-uploads` | private bucket + public CDN path |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | R2 API token |
| `CDN_BASE_URL=https://cdn.ellipse.io` | public asset origin |

**Integration seam:** replace the `writeFile` in `server/routes/uploads.ts` with
a presigned `PUT` URL or a server-side `PutObjectCommand`. Keep the same MIME,
8 MB, UUID-filename, and magic-byte checks.

### 4. Error monitoring — Sentry

| Variable | Notes |
| --- | --- |
| `SENTRY_DSN=https://...` | server project |
| `VITE_SENTRY_DSN=https://...` | browser project |

`npm i @sentry/node`, initialise before `createApp()`, and pass
`Sentry.Handlers.errorHandler()` after the existing `errorHandler` (or capture
inside it with `Sentry.captureException(error)`).

### 5. Bot protection — Cloudflare Turnstile

Signup, login, funding, and help forms are the abuse targets.

| Variable | Notes |
| --- | --- |
| `TURNSTILE_SECRET_KEY=...` | server verification |
| `VITE_TURNSTILE_SITE_KEY=...` | widget |

Verify the token in the auth/funding/help routes before the service call. Keep
the existing IP rate limits as the first line of defence.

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

1. **Stripe** (or Razorpay for India) — money.
2. **Resend** — verification, welcome, funding, help emails.
3. **Cloudflare R2** — logos, covers, pitch decks.
4. **Sentry** — errors before users report them.
5. **Cloudflare Turnstile** — stop signup and pledge abuse.
6. **Upstash Redis** — shared rate limits once you run more than one instance.

Everything else can wait until the corresponding feature is actually used.

## Where secrets are read

Only `server/config.ts` reads environment variables. The frontend receives
public values exclusively through `VITE_*` variables at build time. Server
secrets never enter the client bundle.
