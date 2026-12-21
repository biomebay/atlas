#!/bin/sh
set -eu

out="$(mktemp)"
trap 'rm -f "$out"' EXIT

node ../../scripts/build-size.mjs \
  --app taurus \
  --stage prod \
  --branch "${BUILD_METRICS_BRANCH:-main}" \
  --commit "${BUILD_METRICS_COMMIT:-$(git rev-parse HEAD)}" \
  --out "$out"

if [ -n "${BUILD_METRICS_TOKEN:-}" ]; then
  : "${BUILD_METRICS_URL:?BUILD_METRICS_URL is required when BUILD_METRICS_TOKEN is set}"
  url="${BUILD_METRICS_URL%/}"
  case "$url" in
    */metrics/build) ;;
    *) url="$url/metrics/build" ;;
  esac
  curl -fsS -X POST "$url" \
    -H "Authorization: Bearer ${BUILD_METRICS_TOKEN}" \
    -H "content-type: application/json" \
    --data @"$out"
else
  echo "BUILD_METRICS_TOKEN is not set, metrics were not uploaded"
fi
