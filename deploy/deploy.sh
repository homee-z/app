#!/usr/bin/env bash
# Déploie une version : ./deploy/deploy.sh <tag>   (par défaut : latest)
# Appelé par GitHub Actions après chaque merge sur main, utilisable aussi à la main.
set -euo pipefail
cd "$(dirname "$0")/.."

export TAG="${1:-latest}"

docker compose -f compose.prod.yml pull front back
docker compose -f compose.prod.yml up -d --remove-orphans
docker image prune -f
docker compose -f compose.prod.yml ps
