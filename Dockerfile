# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# Vite inlines VITE_* values at build time. Pass public keys and DSNs here;
# never pass server secrets such as TURNSTILE_SECRET_KEY or S3 keys.
ARG VITE_TURNSTILE_SITE_KEY=
ARG VITE_SENTRY_DSN=
ARG VITE_SENTRY_ENVIRONMENT=
ARG VITE_APP_VERSION=0.2.0
ENV VITE_TURNSTILE_SITE_KEY=$VITE_TURNSTILE_SITE_KEY \
    VITE_SENTRY_DSN=$VITE_SENTRY_DSN \
    VITE_SENTRY_ENVIRONMENT=$VITE_SENTRY_ENVIRONMENT \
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
COPY docker-entrypoint.sh /usr/local/bin/ellipse-entrypoint

# gosu lets the container start as root only long enough to claim a root-owned
# volume, then run the Node process as the unprivileged node user.
RUN apt-get update \
    && apt-get install -y --no-install-recommends gosu \
    && rm -rf /var/lib/apt/lists/* \
    && chmod +x /usr/local/bin/ellipse-entrypoint \
    && mkdir -p /data/uploads \
    && chown -R node:node /app /data

ENV PORT=8787 \
    HOST=0.0.0.0 \
    DATABASE_PATH=/data/ellipse.db \
    UPLOAD_DIR=/data/uploads \
    TRUST_PROXY=0

EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "const p=process.env.PORT||8787;fetch('http://127.0.0.1:'+p+'/api/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/local/bin/ellipse-entrypoint"]
CMD ["node", "server/index.ts"]
