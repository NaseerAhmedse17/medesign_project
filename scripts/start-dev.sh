#!/usr/bin/env bash
# Start Postgres (Homebrew), then all three dev servers in this terminal.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

export PATH="/opt/homebrew/opt/postgresql@16/bin:/usr/local/opt/postgresql@16/bin:$PATH"

if ! command -v pg_isready >/dev/null 2>&1; then
  echo "PostgreSQL client not found. Install with: brew install postgresql@16"
  exit 1
fi

if ! pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
  echo "Starting PostgreSQL (brew services)..."
  brew services start postgresql@16 2>/dev/null || true
  for i in 1 2 3 4 5 6 7 8 9 10; do
    pg_isready -h localhost -p 5432 && break
    sleep 1
  done
fi

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example — add OPENAI_API_KEY for AI features."
fi

echo "Starting campaign-api, ai-service, and web (Ctrl+C stops all)..."
trap 'kill $(jobs -p) 2>/dev/null; exit 0' INT TERM

npm run dev:campaign-api &
npm run dev:ai-service &
npm run dev:web &
wait
