#!/usr/bin/env bash
# Build Atlas app images locally and push them to the local registry.
#
#   scripts/build-local.sh [--help] <minotaur|taurus|sibyl>...
#
# Environment:
#   REGISTRY_HOST  required image registry host
#   STAGE          prod (default)
#   PLATFORM       linux/amd64 (default)
#   DOCKER         docker (default; command prefix for a local builder)
#   PUSH           1 (default); set 0 to build into the local daemon without pushing
#
# App URLs come from the gitignored apps/<app>/.env (.env.local) files.
# Builds use the local Docker daemon unless DOCKER_HOST is exported explicitly.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STAGE="${STAGE:-prod}"
PLATFORM="${PLATFORM:-linux/amd64}"
DOCKER="${DOCKER:-docker}"
PUSH="${PUSH:-1}"

usage() {
  echo "usage: $0 <minotaur|taurus|sibyl>..." >&2
  echo "  REGISTRY_HOST required; app URLs are read from apps/<app>/.env(.local)" >&2
}

for arg in "$@"; do
  case "$arg" in
    -h|--help) usage; exit 0 ;;
  esac
done

if [ "$#" -lt 1 ]; then
  usage
  exit 2
fi

REGISTRY_HOST="${REGISTRY_HOST:?REGISTRY_HOST is required}"

load_env_file() {
  [ -f "$1" ] || return 0
  set -a
  # shellcheck disable=SC1090
  . "$1"
  set +a
}

require_env() {
  local name missing=()
  for name in "$@"; do
    [ -n "${!name:-}" ] || missing+=("$name")
  done
  if [ "${#missing[@]}" -gt 0 ]; then
    echo "missing required environment: ${missing[*]}" >&2
    exit 1
  fi
}

if ! command -v pnpm >/dev/null 2>&1; then
  export PATH="$HOME/.bun/bin:$HOME/Library/pnpm/bin:$PATH"
fi

# Docker accepts a command prefix in DOCKER so callers can point at a remote
# daemon without changing the daemon context of the workstation.
read -r -a DOCKER_CMD <<<"$DOCKER"

sha="$(git -C "$ROOT" rev-parse --short=12 HEAD 2>/dev/null || true)"
[ -n "$sha" ] || sha="local"
if [ -n "$(git -C "$ROOT" status --porcelain --untracked-files=no 2>/dev/null || true)" ]; then
  tag_suffix="-dirty"
  echo "warning: atlas working tree is dirty; tagging sha-${sha}-dirty" >&2
else
  tag_suffix=""
fi

docker_build() {
  local app="$1"
  shift
  local context="$ROOT"
  case "$app" in
    minotaur|taurus) context="$ROOT/apps/$app" ;;
  esac
  local -a args=(buildx build --platform "$PLATFORM")
  if [ "$PUSH" = "1" ]; then
    args+=(--push)
  else
    args+=(--load)
  fi
  args+=(
    -f "$ROOT/apps/$app/Dockerfile"
    -t "$REGISTRY_HOST/$STAGE/$app:latest"
    -t "$REGISTRY_HOST/$STAGE/$app:sha-${sha}${tag_suffix}"
  )
  args+=("$@")
  args+=("$context")
  echo "==> docker build: $app (${PLATFORM})"
  "${DOCKER_CMD[@]}" "${args[@]}"
}

build_minotaur() {
  if ! command -v bun >/dev/null 2>&1; then
    echo "bun is required to build minotaur" >&2
    exit 1
  fi
  load_env_file "$ROOT/apps/minotaur/.env"
  load_env_file "$ROOT/apps/minotaur/.env.local"
  require_env \
    VITE_APP_URL VITE_APP_PORT VITE_API_URL VITE_PANEL_API_URL \
    VITE_LANDING_URL VITE_WIKI_URL VITE_STATUS_URL VITE_UMAMI_URL \
    VITE_PORTAINER_URL VITE_GOTIFY_URL VITE_MAIN_DOMAIN VITE_VOLUME_URL \
    VITE_CAP_URL VITE_CAP_SITE_KEY
  echo "==> minotaur: pnpm install"
  pnpm install --frozen-lockfile --filter minotaur... --ignore-scripts --dir "$ROOT"
  echo "==> minotaur: client bundle + SEO files"
  (
    cd "$ROOT/apps/minotaur"
    NODE_OPTIONS="--max-old-space-size=${ATLAS_BUILD_HEAP:-3072}" pnpm run build:prod
  )
  docker_build minotaur --build-arg "STAGE=$STAGE"
}

build_taurus() {
  load_env_file "$ROOT/apps/taurus/.env"
  load_env_file "$ROOT/apps/taurus/.env.local"
  require_env \
    VITE_LANDING_URL VITE_APP_URL VITE_API_URL VITE_WIKI_URL VITE_VOLUME_URL \
    VITE_MAIN_DOMAIN VITE_SUPPORT_EMAIL VITE_UMAMI_URL PUBLIC_ENV__TG_NAME
  echo "==> taurus: pnpm install"
  pnpm install --frozen-lockfile --filter taurus... --ignore-scripts --dir "$ROOT"
  echo "==> taurus: client bundle + SEO files"
  (
    cd "$ROOT/apps/taurus"
    NODE_OPTIONS="--max-old-space-size=${ATLAS_BUILD_HEAP:-3072}" pnpm run build:prod
  )
  docker_build taurus --build-arg "STAGE=$STAGE"
}

build_sibyl() {
  load_env_file "$ROOT/apps/sibyl/.env"
  load_env_file "$ROOT/apps/sibyl/.env.local"
  require_env \
    NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_LANDING_URL NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_API_URL NEXT_PUBLIC_VOLUME_URL NEXT_PUBLIC_UMAMI_URL
  local -a extra=()
  local name
  for name in NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_LANDING_URL NEXT_PUBLIC_APP_URL NEXT_PUBLIC_API_URL NEXT_PUBLIC_VOLUME_URL NEXT_PUBLIC_UMAMI_URL; do
    extra+=(--build-arg "$name=${!name}")
  done
  if [ -n "${NODE_AUTH_TOKEN:-}" ]; then
    extra+=(--secret id=npm_token,env=NODE_AUTH_TOKEN)
  fi
  docker_build sibyl "${extra[@]}"
}

for app in "$@"; do
  case "$app" in
    minotaur) build_minotaur ;;
    taurus) build_taurus ;;
    sibyl) build_sibyl ;;
    *) echo "unknown atlas app: $app" >&2; exit 2 ;;
  esac
done
