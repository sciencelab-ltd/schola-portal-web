#!/usr/bin/env bash
# Default local quality gate: lint, types, unit tests and all three builds.
set -euo pipefail

cd "$(dirname -- "${BASH_SOURCE[0]}")/.."

bun run lint
bun run typecheck
bun run test
bun run build
