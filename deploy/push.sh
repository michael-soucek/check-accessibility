#!/bin/sh
# Deploy from your Mac:  sh deploy/push.sh ubuntu@<server-ip>
#
# 1. Copies the code to the server (rsync only sends what changed).
# 2. On the server, rebuilds the image (which runs typecheck + tests + build)
#    and swaps the running container for the new one. If any test fails, the
#    build stops and the old version keeps running.
set -eu
SERVER="${1:?Usage: sh deploy/push.sh ubuntu@<server-ip>}"
KEY="${SSH_KEY:-$HOME/.ssh/oracle_a11y}"

rsync -az --delete -e "ssh -i $KEY" \
  --exclude /node_modules --exclude /.next --exclude /data --exclude /output --exclude /extension \
  --exclude .git --exclude .env --exclude '*.tsbuildinfo' --exclude next-env.d.ts --exclude .DS_Store \
  ./ "$SERVER:accessibility-checker/"

ssh -i "$KEY" "$SERVER" 'cd accessibility-checker && docker compose up -d --build && docker image prune -f'
echo "Deployed."
