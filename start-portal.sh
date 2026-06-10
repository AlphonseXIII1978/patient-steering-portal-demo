#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT/patient-steering-portal"
if [[ ! -d node_modules ]]; then
  echo "Installing dependencies..."
  npm install
fi
echo ""
echo "Starting Patient Steering Portal..."
echo "  → http://localhost:5175"
echo "  → http://127.0.0.1:5175"
echo ""
exec npm run start
