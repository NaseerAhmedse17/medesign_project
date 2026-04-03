#!/usr/bin/env bash
# Push this project to https://github.com/NaseerAhmedse17/medesign_project
# Run from repo root: bash scripts/push-to-naseer-github.sh
#
# HTTPS: use a GitHub Personal Access Token when prompted for "password".
# SSH:  git remote set-url origin git@github.com:NaseerAhmedse17/medesign_project.git

set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

GITHUB_USER="NaseerAhmedse17"
REPO_NAME="medesign_project"
REMOTE_URL="https://github.com/${GITHUB_USER}/${REPO_NAME}.git"

if [ ! -d .git ]; then
  git init
  git branch -M main
fi

if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REMOTE_URL"
  echo "Remote origin → $REMOTE_URL"
else
  git remote add origin "$REMOTE_URL"
  echo "Added remote: $REMOTE_URL"
fi

git add -A
if git diff --cached --quiet 2>/dev/null && [ -z "$(git status -u --porcelain 2>/dev/null)" ]; then
  echo "Nothing new to stage."
else
  git commit -m "feat: full-stack assessment monorepo (dashboard, API, AI, WebSocket, speed tasks)" || true
fi

if ! git rev-parse HEAD >/dev/null 2>&1; then
  echo "No local commit yet. Configure git user.name / user.email if needed, then commit and re-run."
  exit 1
fi

# GitHub repo may already have a commit (e.g. .gitattributes); merge histories if needed
if git ls-remote --heads origin main 2>/dev/null | grep -q .; then
  echo "Remote main exists — merging with allow-unrelated-histories (if needed)..."
  git pull origin main --allow-unrelated-histories --no-edit || {
    echo ""
    echo "Merge needs your input. Fix any conflicts, then:"
    echo "  git add -A && git commit && git push -u origin main"
    exit 1
  }
fi

echo "Pushing to $REMOTE_URL ..."
git push -u origin main
echo "Done: https://github.com/${GITHUB_USER}/${REPO_NAME}"
