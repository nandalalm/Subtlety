#!/usr/bin/env bash
# Pull latest code and restart. Run on the VM: bash ~/Subtlety/deploy/deploy.sh
set -euo pipefail
cd "$HOME/Subtlety"
git pull --ff-only
npm ci --omit=dev
pm2 reload subtlety
