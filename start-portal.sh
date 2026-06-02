#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT/patient-steering-portal"
if [[ ! -d node_modules ]]; then
  npm install
fi
exec npm run start
