#!/usr/bin/env bash
# Run one test lane: `unit` needs nothing, `e2e` builds the sites and runs the CMS with Docker.
set -euo pipefail

cd "$(dirname -- "${BASH_SOURCE[0]}")/.."

lane="${1:-unit}"
if (( $# > 0 )); then
  shift
fi

case "$lane" in
  unit)
    exec bun run test "$@"
    ;;
  e2e)
    # The name is explicit because COMPOSE_PROJECT_NAME would win over the one in the file, and the
    # cleanup deletes volumes.
    compose=(docker compose -p schola-portal-web-e2e --env-file tests/e2e/e2e.env
      -f compose.yml -f compose.dev.yml -f tests/e2e/compose.yml)
    cleanup() {
      status=$?
      if (( status != 0 )); then
        "${compose[@]}" logs --tail 50
      fi
      "${compose[@]}" down --volumes --remove-orphans
    }
    trap cleanup EXIT
    # The CMS setup test needs an empty database.
    "${compose[@]}" down --volumes --remove-orphans
    "${compose[@]}" up --build --wait
    bun run --filter '@openschola/a*' build
    bun run test:e2e "$@"
    ;;
  *)
    echo "Usage: scripts/test-suite.sh [unit|e2e] [runner args...]" >&2
    exit 2
    ;;
esac
