#!/usr/bin/env bash
# Préparation d'un VPS Ubuntu/Debian neuf. À lancer une seule fois, en root :
#   sudo bash setup-vps.sh <utilisateur-de-deploiement>
set -euo pipefail

DEPLOY_USER="${1:?Usage: sudo bash setup-vps.sh <utilisateur>}"
APP_DIR=/opt/homeez

apt-get update
apt-get upgrade -y
apt-get install -y ca-certificates curl ufw fail2ban unattended-upgrades

if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi

id "$DEPLOY_USER" >/dev/null 2>&1 || adduser --disabled-password --gecos "" "$DEPLOY_USER"
usermod -aG docker "$DEPLOY_USER"

ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

systemctl enable --now fail2ban
dpkg-reconfigure -f noninteractive unattended-upgrades

mkdir -p "$APP_DIR"
chown "$DEPLOY_USER":"$DEPLOY_USER" "$APP_DIR"

echo "VPS prêt. Dossier de l'application : $APP_DIR (propriétaire : $DEPLOY_USER)"
