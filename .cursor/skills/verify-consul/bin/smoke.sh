#!/usr/bin/env bash
# verify-consul smoke: unauthenticated HTTP checks against a running
# instance (launch.sh first). No browser required — catches boot
# failures, 500s, and auth-gate regressions on the critical surface.
# Usage: bin/smoke.sh [web_port] [api_port]
set -u

WEB=${1:-3000}
API=${2:-8080}
PASS=0; FAIL=0

check() { # name url expected_codes
  local name=$1 url=$2 codes=$3
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$url" 2>/dev/null)
  if echo ",$codes," | grep -q ",$code,"; then
    echo "PASS  $name  $code  $url"
    PASS=$((PASS+1))
  else
    echo "FAIL  $name  got=$code want=$codes  $url"
    FAIL=$((FAIL+1))
  fi
}

# --- Public marketing surface ---
check "landing"            "http://localhost:$WEB/"            "200"
check "pricing"            "http://localhost:$WEB/pricing"    "200"
check "welcome"            "http://localhost:$WEB/welcome"    "200"
check "login"              "http://localhost:$WEB/login"      "200"
check "onboarding"         "http://localhost:$WEB/onboarding" "200"

# --- API health & public endpoints ---
check "api health"         "http://localhost:$API/health"                    "200"
check "api metrics"        "http://localhost:$API/metrics"                   "200"
check "plans catalog"      "http://localhost:$API/api/v1/billing/plans"      "200"

# --- Auth gates must reject anonymous callers ---
check "briefing gated"     "http://localhost:$API/api/v1/briefing"           "401,403"
check "goals gated"        "http://localhost:$API/api/v1/goals?orgId=local"  "401,403"
check "deals gated"        "http://localhost:$API/api/v1/deals?orgId=local"  "401,403"
check "sessions gated"     "http://localhost:$API/api/v1/sessions?orgId=local" "401,403,404"
check "billing sub gated"  "http://localhost:$API/api/v1/billing/subscription?orgId=local" "401,403"
check "account export gated" "http://localhost:$API/api/v1/account/export"   "401,403"

echo "---"
echo "smoke: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
