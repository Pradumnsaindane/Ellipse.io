# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# Vite inlines VITE_* values at build time. Pass public keys and DSNs here;
# never pass server secrets such as TURNSTILE_SECRET_KEY or SUPABASE_SECRET_KEY.
ARG VITE_TURNSTILE_SITE_KEY=
ARG VITE_SENTRY_DSN=
ARG VITE_SENTRY_ENVIRONMENT=
ARG VITE_SENTRY_TRACES_SAMPLE_RATE=
ARG VITE_STRIPE_PUBLISHABLE_KEY=
ARG VITE_APP_VERSION=0.2.0
ENV VITE_TURNSTILE_SITE_KEY=$VITE_TURNSTILE_SITE_KEY \
    VITE_SENTRY_DSN=$VITE_SENTRY_DSN \
    VITE_SENTRY_ENVIRONMENT=$VITE_SENTRY_ENVIRONMENT \
    VITE_SENTRY_TRACES_SAMPLE_RATE=$VITE_SENTRY_TRACES_SAMPLE_RATE \
    VITE_STRIPE_PUBLISHABLE_KEY=$VITE_STRIPE_PUBLISHABLE_KEY \
    VITE_APP_VERSION=$VITE_APP_VERSION
RUN npm run build

FROM node:24-bookworm-slim AS runtime
ARG VITE_TURNSTILE_SITE_KEY=
ENV NODE_ENV=production \
    VITE_TURNSTILE_SITE_KEY=$VITE_TURNSTILE_SITE_KEY
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
COPY --from=build /app/scripts ./scripts
COPY docker-entrypoint.sh /usr/local/bin/ellipse-entrypoint

# gosu lets the container start as root only long enough to claim a root-owned
# volume, then run the Node process as the unprivileged node user.
RUN apt-get update \
    && apt-get install -y --no-install-recommends gosu \
    && rm -rf /var/lib/apt/lists/* \
    && chmod +x /usr/local/bin/ellipse-entrypoint \
    && mkdir -p /var/data/uploads \
    && chown -R node:node /app /var/data

ENV PORT=8787 \
    HOST=0.0.0.0 \
    DATABASE_PATH=/var/data/ellipse.db \
    UPLOAD_DIR=/var/data/uploads \
    TRUST_PROXY=0

EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "const p=process.env.PORT||8787;fetch('http://127.0.0.1:'+p+'/api/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/local/bin/ellipse-entrypoint"]
# Production launcher: guarantees NODE_ENV=production before any app module
# loads and refuses conflicting NODE_ENV values (see scripts/start-prod.mjs).
# PORT is injected by the host (Render) at runtime and overrides the default
# below; HOST=0.0.0.0 above makes the app reachable through the platform proxy.
CMD ["node", "scripts/start-prod.mjs"]
