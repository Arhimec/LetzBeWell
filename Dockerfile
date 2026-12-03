# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM litestream/litestream:0.3.13 AS litestream

FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=8080
ENV DATA_DIR=/tmp/data
ENV DATABASE_PATH=/tmp/data/letzbewell.db
ENV UPLOAD_DIR=/tmp/data/uploads
ENV TRUST_PROXY=true
ENV COOKIE_SECURE=true

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /tmp/data/uploads \
  && chown -R node:node /app /tmp/data

COPY --from=litestream /usr/local/bin/litestream /usr/local/bin/litestream
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
COPY --chown=node:node litestream.yml ./litestream.yml
COPY --chown=node:node docker-entrypoint.sh ./docker-entrypoint.sh

RUN chmod +x /app/docker-entrypoint.sh

USER node
EXPOSE 8080

ENTRYPOINT ["/app/docker-entrypoint.sh"]
