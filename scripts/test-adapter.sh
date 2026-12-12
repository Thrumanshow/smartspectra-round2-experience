#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

node --check src/adapters/smartspectra-signal.mjs
node --check src/adapters/smartspectra-signal.test.mjs
node src/adapters/smartspectra-signal.test.mjs
bash scripts/test-experience.sh
bash scripts/check-secrets.sh
bash scripts/verify-repo.sh
