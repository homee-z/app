#!/usr/bin/env bash
# Renouvellement des certificats (sans couper le site). À mettre en cron, par exemple :
#   0 3 * * 1 /opt/homeez/deploy/renew-certs.sh >> /var/log/homeez-certs.log 2>&1
set -euo pipefail
cd "$(dirname "$0")/.."

docker compose -f compose.prod.yml run --rm certbot renew \
  --webroot -w /var/www/certbot --quiet
docker compose -f compose.prod.yml exec nginx nginx -s reload
