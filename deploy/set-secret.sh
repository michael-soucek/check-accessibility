#!/bin/sh
# Put a secret (API key, client secret) into the server's .env, then restart
# the app so it's used. The value is typed at a hidden prompt: it never
# appears on screen, in the shell history, or in this repository.
#
# Usage:  sh deploy/set-secret.sh ubuntu@<server-ip> RESEND_API_KEY
set -eu
SERVER="${1:?Usage: sh deploy/set-secret.sh ubuntu@<server-ip> NAME}"
NAME="${2:?Which setting? e.g. RESEND_API_KEY}"
KEY="${SSH_KEY:-$HOME/.ssh/oracle_a11y}"

case "$NAME" in *[!A-Z0-9_]*) echo "Setting names are CAPITALS, digits and _ only." >&2; exit 1;; esac

printf "Paste the value for %s (it won't show), then press Enter: " "$NAME"
stty -echo 2>/dev/null || true; IFS= read -r VALUE; stty echo 2>/dev/null || true; echo
[ -n "$VALUE" ] || { echo "Nothing entered; nothing changed." >&2; exit 1; }

# Sent over the encrypted SSH connection on standard input, not on the command line.
printf '%s' "$VALUE" | ssh -i "$KEY" "$SERVER" "
  cd accessibility-checker && touch .env && chmod 600 .env &&
  v=\$(cat) && grep -v '^$NAME=' .env > .env.tmp || true;
  printf '%s=%s\n' '$NAME' \"\$v\" >> .env.tmp && mv .env.tmp .env && chmod 600 .env &&
  docker compose up -d >/dev/null 2>&1 && echo 'Saved on the server and the app restarted.'"
