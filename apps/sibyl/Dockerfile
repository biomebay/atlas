# syntax=docker/dockerfile:1

# Wiki app of the atlas monorepo: TanStack Start (Vite + Nitro) + PostgreSQL.
# The build context is the repository root (see .github/workflows/build-sibyl.yml).
ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-alpine AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH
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

FROM deps AS builder
WORKDIR /app
ARG VITE_SITE_URL
ARG VITE_LANDING_URL
ARG VITE_APP_URL
ARG VITE_API_URL
ARG VITE_VOLUME_URL
ARG VITE_UMAMI_URL
ENV NODE_ENV=production \
    VITE_SITE_URL=$VITE_SITE_URL \
    VITE_LANDING_URL=$VITE_LANDING_URL \
    VITE_APP_URL=$VITE_APP_URL \
    VITE_API_URL=$VITE_API_URL \
    VITE_VOLUME_URL=$VITE_VOLUME_URL \
    VITE_UMAMI_URL=$VITE_UMAMI_URL
COPY . .
RUN test -n "$VITE_SITE_URL" \
    && test -n "$VITE_LANDING_URL" \
    && test -n "$VITE_APP_URL" \
    && test -n "$VITE_API_URL" \
    && test -n "$VITE_VOLUME_URL" \
    && test -n "$VITE_UMAMI_URL" \
    && pnpm --filter sibyl build

# --- runtime: Nitro node-server output only ---
FROM node:${NODE_VERSION}-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    HOSTNAME=0.0.0.0 \
    WIKI_MIGRATIONS_DIR=/app/apps/sibyl/drizzle

RUN addgroup -S -g 1001 nodejs \
 && adduser -S -u 1001 -G nodejs sibyl

# npm and corepack are only needed while building; dropping them shrinks the
# runtime and removes their bundled dependencies (and their CVEs) entirely
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
 && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

COPY --from=builder --chown=sibyl:nodejs /app/apps/sibyl/.output ./apps/sibyl/.output
COPY --from=builder --chown=sibyl:nodejs /app/apps/sibyl/drizzle ./apps/sibyl/drizzle

WORKDIR /app/apps/sibyl
USER sibyl
EXPOSE 3000
STOPSIGNAL SIGTERM

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" >/dev/null || exit 1

CMD ["node", ".output/server/index.mjs"]
