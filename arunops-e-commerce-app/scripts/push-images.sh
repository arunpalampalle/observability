#!/usr/bin/env bash
set -euo pipefail
REGION="${AWS_REGION:-ap-south-1}"
ACCOUNT="$(aws sts get-caller-identity --query Account --output text)"
REGISTRY="${ACCOUNT}.dkr.ecr.${REGION}.amazonaws.com"
aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "$REGISTRY"
for d in services/*; do
  name="$(basename "$d")"
  docker tag "arunops-${name}:1.0.0" "${REGISTRY}/arunops-dev-${name}:1.0.0"
  docker push "${REGISTRY}/arunops-dev-${name}:1.0.0"
done
docker tag arunops-frontend:1.0.0 "${REGISTRY}/arunops-dev-frontend:1.0.0"
docker push "${REGISTRY}/arunops-dev-frontend:1.0.0"
