#!/usr/bin/env bash
# One-time setup for Subtlety on a fresh Ubuntu 24.04 e2-micro.
# Usage: bash setup.sh subtlety.sytes.net
set -euo pipefail

DOMAIN="${1:?Usage: bash setup.sh subtlety.sytes.net}"
APP_DIR="$HOME/Subtlety"
REPO="https://github.com/nandalalm/Subtlety.git"

# 2 GB swap: e2-micro only has 1 GB RAM, npm install needs headroom
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
fi

# Node 24 LTS, Nginx, Certbot, PM2
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs nginx certbot python3-certbot-nginx git
sudo npm install -g pm2

# App code
if [ ! -d "$APP_DIR" ]; then
  git clone "$REPO" "$APP_DIR"
fi
cd "$APP_DIR"
npm ci --omit=dev

if [ ! -f .env ]; then
  echo ">> $APP_DIR/.env is missing. Upload it, then re-run this script."
  exit 1
fi

# Run with PM2 and survive reboots
pm2 startOrReload deploy/ecosystem.config.cjs
pm2 save
sudo env PATH="$PATH" pm2 startup systemd -u "$USER" --hp "$HOME"

# Nginx reverse proxy
sed "s/__DOMAIN__/$DOMAIN/g" deploy/nginx.conf | sudo tee /etc/nginx/sites-available/subtlety > /dev/null
sudo ln -sf /etc/nginx/sites-available/subtlety /etc/nginx/sites-enabled/subtlety
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

echo ">> Done. Point DNS for $DOMAIN to this VM, then run:"
echo "   sudo certbot --nginx -d $DOMAIN"
