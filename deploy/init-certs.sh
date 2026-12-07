#!/usr/bin/env bash
# Premier certificat HTTPS (une seule fois, avant le premier démarrage de nginx).
# Prérequis : les DNS de home-ez.app, www, api et status pointent vers ce VPS,
# et le port 80 est libre (nginx pas encore lancé).
set -euo pipefail
cd "$(dirname "$0")/.."

source .env
: "${CERTBOT_EMAIL:?CERTBOT_EMAIL manquant dans .env}"

sudo docker run --rm -p 80:80 \
  -v /etc/letsencrypt:/etc/letsencrypt \
  certbot/certbot:latest certonly --standalone \
  --cert-name home-ez.app \
  -d home-ez.app -d www.home-ez.app -d api.home-ez.app -d status.home-ez.app \
  --email "$CERTBOT_EMAIL" --agree-tos --no-eff-email
