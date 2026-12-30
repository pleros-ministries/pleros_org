#!/usr/bin/env bash
# Gets a Claude Code cloud session ready to work on Pleros. Runs at the start of every session
# (.claude/settings.json) and does nothing on anyone's own computer.
set -euo pipefail

[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0

cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/..}"

# The same placeholders as .github/workflows/ci.yml: enough for the database and auth clients
# to load. They open nothing real. Never put production values here: this repo is public.
if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
  cat >> "$CLAUDE_ENV_FILE" <<'VARS'
export DATABASE_URL=postgresql://ci:ci@localhost:5432/ci
export DATABASE_URL_UNPOOLED=postgresql://ci:ci@localhost:5432/ci
export BETTER_AUTH_SECRET=ci-placeholder-secret-not-used-in-production-000000
export BETTER_AUTH_URL=http://localhost:3000
export NEXT_TELEMETRY_DISABLED=1
VARS
fi

# Install only when the lockfile or the Node version has changed since the last install.
stamp=node_modules/.cloud-setup
want="$(node -v) $(sha256sum package-lock.json | cut -d' ' -f1)"
if [ "$(cat "$stamp" 2>/dev/null || true)" != "$want" ]; then
  if ! npm ci --no-audit --no-fund > /tmp/pleros-npm-ci.log 2>&1; then
    echo "Pleros setup: npm ci failed. The end of /tmp/pleros-npm-ci.log:"
    tail -n 30 /tmp/pleros-npm-ci.log
    exit 0
  fi
  echo "$want" > "$stamp"
fi

echo "Pleros setup: packages are installed. This cloud session has placeholder settings and no live database; see 'Cloud sessions' in CLAUDE.md."
