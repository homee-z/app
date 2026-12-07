#!/usr/bin/env bash
# Ajoute un sous-domaine au certificat existant, sans couper le site (nginx reste lancé).
# Utilisé pour status.home-ez.app. Prérequis : le DNS du sous-domaine pointe déjà vers ce VPS
# et nginx tourne avec la version de nginx.conf qui connaît ce sous-domaine.
set -euo pipefail
cd "$(dirname "$0")/.."

source .env
: "${CERTBOT_EMAIL:?CERTBOT_EMAIL manquant dans .env}"

docker compose -f compose.prod.yml run --rm certbot certonly \
  --webroot -w /var/www/certbot \
  --cert-name home-ez.app --expand \
  -d home-ez.app -d www.home-ez.app -d api.home-ez.app -d status.home-ez.app \
  --email "$CERTBOT_EMAIL" --agree-tos --no-eff-email --non-interactive
docker compose -f compose.prod.yml exec nginx nginx -s reload
