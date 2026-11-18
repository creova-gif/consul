#!/usr/bin/env bash
# verify-consul doctor: read-only — is this instance worth driving? Exit 0 = yes.
set -u

ok=1

H=$(curl -sf --max-time 5 http://localhost:8080/health 2>/dev/null)
if printf '%s' "$H" | grep -q '"service":"founderos-orchestrator"'; then
  echo "api :8080 HEALTHY — $(printf '%s' "$H" | tr -d '\n' | sed 's/.*"activeAIProvider":"\([^"]*\)".*"storageMode":"\([^"]*\)".*/provider=\1 storage=\2/')"
else
  echo "api :8080 NOT the consul orchestrator (or down)"
  ok=0
fi

# Web: a bound listener that accepts TCP is worth driving even mid-compile —
# Next compiles each route on first hit and can hold a request for a minute+.
WLPID=$(lsof -nP -tiTCP:3000 -sTCP:LISTEN 2>/dev/null | head -1)
if [ -n "$WLPID" ]; then
  W=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 http://localhost:3000/ 2>/dev/null)
  [ "$W" = "200" ] && echo "web :3000 SERVING (pid $WLPID)" || echo "web :3000 listening but / returned '$W' — first-hit compile can take minutes on this checkout; retry"
else
  echo "web :3000 no listener"
  ok=0
fi

echo "--- listeners ---"
lsof -nP -iTCP:8080 -sTCP:LISTEN 2>/dev/null
lsof -nP -iTCP:3000 -sTCP:LISTEN 2>/dev/null

if [ -f .verify-run.env ]; then
  # shellcheck disable=SC1091
  . ./.verify-run.env
  for v in API_LPID WEB_LPID; do
    p=$(eval "echo \${$v:-}")
    if [ -n "$p" ] && kill -0 "$p" 2>/dev/null; then echo "$v=$p alive (ours)"; else echo "$v=${p:-unset} not running — listener above is NOT ours, do not drive it"; ok=0; fi
  done
else
  echo "no .verify-run.env — listeners above (if any) are not ours; launch via bin/launch.sh on free ports"
fi

B=${BROWSE:-$HOME/.claude/skills/gstack/browse/dist/browse}
[ -x "$B" ] && echo "browse harness: present" || echo "browse harness: MISSING at $B (rebuild: cd ~/gstack && bun run build)"

[ "$ok" = 1 ] && { echo "DOCTOR_OK"; exit 0; } || { echo "DOCTOR_FAIL"; exit 1; }
