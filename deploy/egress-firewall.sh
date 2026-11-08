#!/bin/sh
# Network firewall for the scanner: the app container may NOT open
# connections to any private or internal address. Runs at every boot
# (see a11y-egress.service).
#
# Why, when safeUrl.ts already checks addresses? That check happens in our
# code, at the moment we look the name up. A hostile site can answer the
# lookup with a public address and, a second later, a private one (a "DNS
# rebinding" attack). The firewall sits below our code, in the server's
# kernel, and checks every single connection, so it can't be tricked that
# way. Two independent layers: "defence in depth".
set -eu

APP=172.30.0.10 # the app container's fixed address (compose.yaml)

# Our own chain of rules, emptied and refilled each time (safe to re-run).
iptables -N A11Y-EGRESS 2>/dev/null || iptables -F A11Y-EGRESS
# Replies to connections that came IN (visitors via Caddy) are fine.
iptables -A A11Y-EGRESS -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN
# The same blocked ranges as safeUrl.ts.
for net in 0.0.0.0/8 10.0.0.0/8 100.64.0.0/10 127.0.0.0/8 169.254.0.0/16 172.16.0.0/12 \
  192.0.0.0/24 192.0.2.0/24 192.88.99.0/24 192.168.0.0/16 198.18.0.0/15 198.51.100.0/24 \
  203.0.113.0/24 224.0.0.0/4 240.0.0.0/4; do
  iptables -A A11Y-EGRESS -d "$net" -j REJECT
done

# Traffic from the app to other machines passes through Docker's
# DOCKER-USER chain; traffic to this server itself goes through INPUT.
iptables -C DOCKER-USER -s "$APP" -j A11Y-EGRESS 2>/dev/null || iptables -I DOCKER-USER -s "$APP" -j A11Y-EGRESS
iptables -C INPUT -s "$APP" -m conntrack --ctstate NEW -j REJECT 2>/dev/null ||
  iptables -I INPUT -s "$APP" -m conntrack --ctstate NEW -j REJECT

# Oracle's Ubuntu image rejects all incoming traffic except SSH. Open the web ports.
for port in 80 443; do
  iptables -C INPUT -p tcp --dport "$port" -j ACCEPT 2>/dev/null || iptables -I INPUT -p tcp --dport "$port" -j ACCEPT
done
iptables -C INPUT -p udp --dport 443 -j ACCEPT 2>/dev/null || iptables -I INPUT -p udp --dport 443 -j ACCEPT

echo "Egress firewall active for $APP"
