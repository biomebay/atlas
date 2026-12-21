# syntax=docker/dockerfile:1

# Wiki app of the atlas monorepo: Next.js 16 standalone + PostgreSQL.
# The build context is the repository root (see .github/workflows/build-sibyl.yml).
ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-alpine AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    NEXT_TELEMETRY_DISABLED=1
COPY package.json /tmp/package.json
RUN PNPM_VERSION="$(node -p 'require("/tmp/package.json").packageManager.split("@")[1]')" \
    && npm install -g "pnpm@${PNPM_VERSION}" \
    && rm -f /tmp/package.json

# --- dependencies: workspace manifests only, so source edits reuse the install layer ---
FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/minotaur/package.json ./apps/minotaur/package.json
COPY apps/sibyl/package.json ./apps/sibyl/package.json
COPY apps/taurus/package.json ./apps/taurus/package.json
COPY pkgs/assets/package.json ./pkgs/assets/package.json
COPY pkgs/config-biome/package.json ./pkgs/config-biome/package.json
COPY pkgs/config-typescript/package.json ./pkgs/config-typescript/package.json
COPY pkgs/shared/package.json ./pkgs/shared/package.json
COPY pkgs/ui/package.json ./pkgs/ui/package.json
# Optional GitHub Packages token for private @projectfasberry packages.
RUN --mount=type=secret,id=npm_token \
    sh -c 'if [ -s /run/secrets/npm_token ]; then printf "@projectfasberry:registry=https://npm.pkg.github.com\n//npm.pkg.github.com/:_authToken=%s\nalways-auth=true\n" "$(cat /run/secrets/npm_token)" > /root/.npmrc; fi' \
    && pnpm install --frozen-lockfile --filter sibyl... --ignore-scripts

# --- build: no database access, every page is dynamic ---
FROM deps AS builder
WORKDIR /app
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_LANDING_URL
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_VOLUME_URL
ARG NEXT_PUBLIC_UMAMI_URL
ENV NODE_ENV=production \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_LANDING_URL=$NEXT_PUBLIC_LANDING_URL \
    NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_VOLUME_URL=$NEXT_PUBLIC_VOLUME_URL \
    NEXT_PUBLIC_UMAMI_URL=$NEXT_PUBLIC_UMAMI_URL
COPY . .
RUN test -n "$NEXT_PUBLIC_SITE_URL" \
    && test -n "$NEXT_PUBLIC_LANDING_URL" \
    && test -n "$NEXT_PUBLIC_APP_URL" \
    && test -n "$NEXT_PUBLIC_API_URL" \
    && test -n "$NEXT_PUBLIC_VOLUME_URL" \
    && test -n "$NEXT_PUBLIC_UMAMI_URL" \
    && pnpm --filter sibyl build

# --- runtime: standalone output only ---
FROM node:${NODE_VERSION}-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    WIKI_MIGRATIONS_DIR=/app/apps/sibyl/drizzle

RUN addgroup -S -g 1001 nodejs \
 && adduser -S -u 1001 -G nodejs nextjs

# npm and corepack are only needed while building; dropping them shrinks the
# runtime and removes their bundled dependencies (and their CVEs) entirely
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
 && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

COPY --from=builder --chown=nextjs:nodejs /app/apps/sibyl/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/sibyl/.next/static ./apps/sibyl/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/sibyl/public ./apps/sibyl/public
# migrations are applied by the app on start (lib/db.ts)
COPY --from=builder --chown=nextjs:nodejs /app/apps/sibyl/drizzle ./apps/sibyl/drizzle

WORKDIR /app/apps/sibyl
USER nextjs
EXPOSE 3000
STOPSIGNAL SIGTERM

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" >/dev/null || exit 1

CMD ["node", "server.js"]
