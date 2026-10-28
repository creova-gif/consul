#!/usr/bin/env bash
set -e

# FounderOS - GCP Cloud Run Deployment Script
PROJECT_ID=${GCP_PROJECT_ID:-$(gcloud config get-value project)}
REGION=${GCP_REGION:-"us-central1"}
SERVICE_NAME="founderos-orchestrator"
IMAGE_TAG="gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest"

echo "=================================================="
echo " Deploying FounderOS Orchestrator to GCP Cloud Run "
echo " Project: ${PROJECT_ID}"
echo " Region:  ${REGION}"
echo " Service: ${SERVICE_NAME}"
echo "=================================================="

# 1. Build Container Image via Cloud Build
echo "Building container image with Google Cloud Build..."
gcloud builds submit --tag "${IMAGE_TAG}" -f apps/api/Dockerfile .

# 2. Deploy to Cloud Run
echo "Deploying service to Cloud Run..."
gcloud run deploy "${SERVICE_NAME}" \
  --image "${IMAGE_TAG}" \
  --platform managed \
  --region "${REGION}" \
  --allow-unauthenticated \
  --set-env-vars="NODE_ENV=production,AI_PROVIDER=simulation" \
  --memory 1Gi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 10

echo "✅ FounderOS successfully deployed to Cloud Run!"
gcloud run services describe "${SERVICE_NAME}" --platform managed --region "${REGION}" --format="value(status.url)"
