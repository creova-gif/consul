#!/usr/bin/env bash
set -e

# FounderOS - GCP Cloud Run Multi-Service Deployment Script
PROJECT_ID=${GCP_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || echo "your-gcp-project-id")}
REGION=${GCP_REGION:-"us-central1"}

API_SERVICE="founderos-orchestrator"
WEB_SERVICE="founderos-web"

API_IMAGE="gcr.io/${PROJECT_ID}/${API_SERVICE}:latest"
WEB_IMAGE="gcr.io/${PROJECT_ID}/${WEB_SERVICE}:latest"

echo "=========================================================="
echo " Deploying FounderOS to Google Cloud Run (GCP)            "
echo " Project: ${PROJECT_ID}"
echo " Region:  ${REGION}"
echo " Services: ${API_SERVICE} (API) & ${WEB_SERVICE} (Web)  "
echo "=========================================================="

# 1. Build and Deploy Orchestrator API
echo "--- 1/2 Building & Deploying Orchestrator API ---"
gcloud builds submit --tag "${API_IMAGE}" -f apps/api/Dockerfile .

gcloud run deploy "${API_SERVICE}" \
  --image "${API_IMAGE}" \
  --platform managed \
  --region "${REGION}" \
  --allow-unauthenticated \
  --set-env-vars="NODE_ENV=production,AI_PROVIDER=simulation" \
  --memory 1Gi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 10

API_URL=$(gcloud run services describe "${API_SERVICE}" --platform managed --region "${REGION}" --format="value(status.url)")
echo "✅ Orchestrator API live at: ${API_URL}"

# 2. Build and Deploy Next.js Web App
echo "--- 2/2 Building & Deploying Next.js Web Dashboard ---"
gcloud builds submit --tag "${WEB_IMAGE}" -f apps/web/Dockerfile .

gcloud run deploy "${WEB_SERVICE}" \
  --image "${WEB_IMAGE}" \
  --platform managed \
  --region "${REGION}" \
  --allow-unauthenticated \
  --set-env-vars="NODE_ENV=production,NEXT_PUBLIC_API_URL=${API_URL}" \
  --memory 1Gi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 10

WEB_URL=$(gcloud run services describe "${WEB_SERVICE}" --platform managed --region "${REGION}" --format="value(status.url)")
echo "✅ Next.js Web Dashboard live at: ${WEB_URL}"

echo "=========================================================="
echo " FounderOS Multi-Agent Accelerator Platform Deployed!"
echo " Web Portal: ${WEB_URL}/apply"
echo " Dashboard:  ${WEB_URL}/dashboard/applications"
echo " API Docs:   ${API_URL}/health"
echo "=========================================================="
