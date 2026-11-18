#!/usr/bin/env bash
# verify-consul launch: start api (:8080) + web (:3000), wait for ready, record PIDs.
# Run from the repo root. Writes .verify-run.env (API_LPID, WEB_LPID, EV, EV_DIR) —
# the LISTENER pids (what cleanup kills), since npm wrappers spawn and exit.
set -u

ROOT=$(git rev-parse --show-toplevel 2>/dev/null || pwd)
cd "$ROOT" || { echo "FAIL: cannot enter repo root $ROOT"; exit 1; }

EV=$(date -u +%Y%m%dT%H%M%SZ)
EV_DIR="$ROOT/.cursor/skills/verify-consul/evidence/$EV"
mkdir -p "$EV_DIR"

LOG_API="$EV_DIR/api.log"
LOG_WEB="$EV_DIR/web.log"

# Refuse to double-drive: someone already owns our ports.
if lsof -nP -iTCP:8080 -sTCP:LISTEN >/dev/null 2>&1 || lsof -nP -iTCP:3000 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "FAIL: port 8080 or 3000 already has a listener — that is not our instance."
  echo "Run bin/doctor.sh to see who owns it; launch on alternate ports instead:"
  echo "  PORT=8081 npm --workspace=apps/api run dev"
  echo "  NEXT_PUBLIC_API_URL=http://localhost:8081 npm --workspace=apps/web exec next dev -p 3100"
  exit 2
fi

(cd apps/api && npm run dev) >"$LOG_API" 2>&1 &
(cd apps/web && npm run dev) >"$LOG_WEB" 2>&1 &

echo "EV=$EV"
echo "EV_DIR=$EV_DIR"

# Wait for both ports to bind (tcp listen), then for the app to answer HTTP.
API_LPID=""; WEB_LPID=""
for _ in $(seq 1 60); do
  [ -z "$API_LPID" ] && API_LPID=$(lsof -nP -tiTCP:8080 -sTCP:LISTEN 2>/dev/null | head -1)
  [ -z "$WEB_LPID" ] && WEB_LPID=$(lsof -nP -tiTCP:3000 -sTCP:LISTEN 2>/dev/null | head -1)
  A=$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 http://localhost:8080/health 2>/dev/null)
  W=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 http://localhost:3000/ 2>/dev/null)
  if [ -n "$API_LPID" ] && [ -n "$WEB_LPID" ] && [ "$A" = "200" ] && [ "$W" = "200" ]; then
    echo "API_LPID=$API_LPID"
    echo "WEB_LPID=$WEB_LPID"
    printf 'API_LPID=%s\nWEB_LPID=%s\nEV=%s\nEV_DIR=%s\n' "$API_LPID" "$WEB_LPID" "$EV" "$EV_DIR" > .verify-run.env
    echo "READY api=$A web=$W"
    exit 0
  fi
  # Bail early if a server died (e.g. ETIMEDOUT crash) — ports never bind.
  if ! pgrep -f "tsx watch src/index.ts" >/dev/null 2>&1 && [ -z "$API_LPID" ]; then
    echo "FAIL: api process gone and :8080 unbound — see $LOG_API (ETIMEDOUT? run the find|xargs cat materialize step in SKILL.md)"
    exit 1
  fi
  if ! pgrep -f "next dev -p 3000" >/dev/null 2>&1 && [ -z "$WEB_LPID" ]; then
    echo "FAIL: web process gone and :3000 unbound — see $LOG_WEB (ETIMEDOUT? run the find|xargs cat materialize step in SKILL.md)"
    exit 1
  fi
  sleep 3
done
echo "FAIL: timeout — api_lpid=${API_LPID:-none} web_lpid=${WEB_LPID:-none} api=$A web=$W; logs: $LOG_API $LOG_WEB"
exit 1
