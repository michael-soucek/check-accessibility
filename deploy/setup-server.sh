#!/bin/sh
# One-time setup of a fresh Oracle Cloud Ubuntu 24.04 server.
# Run ON THE SERVER, from the project folder:  sudo sh deploy/setup-server.sh
set -eu

# 1. Updates, and Docker from Ubuntu's own repository.
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get upgrade -y
DEBIAN_FRONTEND=noninteractive apt-get install -y docker.io docker-compose-v2 unattended-upgrades
systemctl enable --now docker
# Let the normal "ubuntu" user run docker without sudo.
usermod -aG docker "${SUDO_USER:-ubuntu}"

# 2. Security updates install themselves automatically.
dpkg-reconfigure -f noninteractive unattended-upgrades

# 3. The scanner firewall, now and at every boot.
install -m 755 deploy/egress-firewall.sh /usr/local/sbin/a11y-egress-firewall.sh
install -m 644 deploy/a11y-egress.service /etc/systemd/system/a11y-egress.service
systemctl daemon-reload
systemctl enable --now a11y-egress.service

echo "Server ready. Log out and back in (so the docker group applies), then deploy."
