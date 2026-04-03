#!/usr/bin/env bash
# Create initial commit and push to GitHub (run from your machine — requires git + network).
# Usage:
#   chmod +x scripts/github-push.sh
#   ./scripts/github-push.sh
#
# With GitHub CLI (recommended):
#   brew install gh && gh auth login
#   ./scripts/github-push.sh --create-remote   # creates public repo and pushes

set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

NAME="$(basename "$REPO_ROOT")"

if [ ! -d .git ]; then
  git init
  git branch -M main
  echo "Initialized git repository."
fi

git add -A
if git diff --cached --quiet && git diff --quiet; then
  echo "No changes to commit."
else
  git commit -m "feat: full-stack assessment monorepo (dashboard, API, AI service, WebSocket alerts, speed tasks)" || true
fi

if [ "${1:-}" = "--create-remote" ] && command -v gh >/dev/null 2>&1; then
  if gh auth status >/dev/null 2>&1; then
    gh repo create "$NAME" --public --source=. --remote=origin --push
    echo "Done: remote origin and push completed."
    exit 0
  else
    echo "Run: gh auth login"
    exit 1
  fi
fi

echo ""
echo "Repository is ready. To push to GitHub:"
echo ""
echo "  1. Create a new empty repository at https://github.com/new (no README/license if pushing existing history)."
echo "  2. Add the remote and push:"
echo ""
echo "     git remote add origin git@github.com:YOUR_USERNAME/${NAME}.git"
echo "     # or: git remote add origin https://github.com/YOUR_USERNAME/${NAME}.git"
echo "     git push -u origin main"
echo ""
echo "Or install GitHub CLI and run:"
echo "     gh auth login"
echo "     ./scripts/github-push.sh --create-remote"
echo ""
