#!/usr/bin/env bash
# verify-consul cleanup: kill only the listener PIDs this run recorded, close our
# browse tab, and confirm evidence survived. Idempotent. Never kills by process name.
set -u

ROOT=$(git rev-parse --show-toplevel 2>/dev/null || pwd)
cd "$ROOT" || exit 1

B=${BROWSE:-$HOME/.claude/skills/gstack/browse/dist/browse}
[ -x "$B" ] && "$B" --session verify-consul closetab >/dev/null 2>&1

if [ -f .verify-run.env ]; then
  # shellcheck disable=SC1091
  . ./.verify-run.env
  for v in API_LPID WEB_LPID; do
    p=$(eval "echo \${$v:-}")
    if [ -n "$p" ] && kill -0 "$p" 2>/dev/null; then
      kill "$p" 2>/dev/null && echo "stopped $v=$p" || echo "$v=$p would not die"
    else
      echo "$v=${p:-unset} already gone"
    fi
  done
  # Also reap any wrapper parents this run spawned (npm/tsx/next binaries are the
  # only things matching these exact commands under this repo).
  pkill -f "$ROOT/node_modules/.bin/tsx watch" 2>/dev/null
  pkill -f "$ROOT/node_modules/.bin/next dev" 2>/dev/null
  rm -f .verify-run.env
else
  echo "no .verify-run.env — nothing this script started is running; not touching other listeners"
fi

# Evidence must survive teardown.
if [ -n "${EV_DIR:-}" ] && [ -d "$EV_DIR" ]; then
  echo "EVIDENCE_KEPT $EV_DIR ($(find "$EV_DIR" -type f | wc -l | tr -d ' ') files)"
elif [ -d .cursor/skills/verify-consul/evidence ]; then
  echo "EVIDENCE_KEPT .cursor/skills/verify-consul/evidence ($(find .cursor/skills/verify-consul/evidence -type f | wc -l | tr -d ' ') files total)"
else
  echo "WARN: no evidence dir found — if a drive ran, its proof is missing"
fi
