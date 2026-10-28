#!/usr/bin/env bash
# FounderOS Monorepo Dev Runner

echo "=========================================================="
echo " Starting FounderOS Monorepo Services                    "
echo "=========================================================="

cleanup() {
  echo ""
  echo "Shutting down FounderOS services..."
  kill $(jobs -p) 2>/dev/null || true
  exit 0
}

trap cleanup SIGINT SIGTERM

echo "-> Starting Orchestrator API on http://localhost:8080"
(cd apps/api && npm run dev) &

echo "-> Starting Next.js Web Dashboard on http://localhost:3000"
(cd apps/web && npm run dev) &

echo ""
echo "🚀 FounderOS is running!"
echo "   - Web Portal: http://localhost:3000"
echo "   - API Engine: http://localhost:8080"
echo "   Press Ctrl+C to stop both services."
echo ""

wait
