#!/usr/bin/env bash
# Runs the scenario builder locally, at http://127.0.0.1:$PORT/web/app/.
#
# Runs npm ci when node_modules/ is missing, then the Vite dev server
# (npm run dev), which serves /web/repo/ from the repository root.
#
# Needs git, and Node and npm (the version in web/.nvmrc).
#
# Usage: web/serve.sh [PORT]    (default 8000)

set -euo pipefail

web=$(cd "$(dirname "$0")" && pwd)
port=${1:-${PORT:-8000}}

command -v node >/dev/null || { echo "Node is required: https://nodejs.org" >&2; exit 1; }
command -v npm >/dev/null || { echo "npm is required: https://nodejs.org" >&2; exit 1; }

[[ -d "$web/node_modules" ]] || (cd "$web" && npm ci)

echo "Open http://127.0.0.1:$port/web/app/ (Ctrl+C to stop)"
cd "$web"
exec npm run dev -- --host 127.0.0.1 --port "$port" --strictPort
