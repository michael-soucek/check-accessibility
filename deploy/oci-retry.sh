#!/bin/bash
# Get a free Oracle ARM server, even when Oracle is "out of capacity".
# Run from your Mac:  caffeinate -i bash deploy/oci-retry.sh
#
# What it does:
# 1. Builds the network once (safe to re-run, it reuses what exists):
#    VCN (private network) -> internet gateway (its door to the internet)
#    -> route "everything else goes out the door" -> public subnet
#    -> firewall list allowing only SSH (22) and web (80, 443).
# 2. Every few minutes asks each Chicago data centre (availability domain)
#    for a VM.Standard.A1.Flex server, 2 CPUs / 12 GB first, then 1 / 6 GB.
#    Free ARM capacity is popular, so "Out of host capacity" is normal.
# 3. On success: prints the public IP, shows a Mac notification, stops.
set -uo pipefail

OCI="${OCI:-$HOME/.oci/venv/bin/oci}"
NAME=a11y
SSH_PUB="$HOME/.ssh/oracle_a11y.pub"
WAIT_SECONDS="${WAIT_SECONDS:-180}"
LOG="$HOME/.oci/a11y-retry.log"

log() { echo "$(date '+%H:%M:%S') $*" | tee -a "$LOG"; }
q() { "$OCI" "$@" --raw-output 2>>"$LOG"; } # run a query, print one value

# The tenancy (the account's top folder) is our compartment.
C=$(awk -F= '/^tenancy/{print $2; exit}' "$HOME/.oci/config")
[ -n "$C" ] || { echo "No tenancy in ~/.oci/config"; exit 1; }

# ---------- 1. Network ----------
VCN=$(q network vcn list -c "$C" --display-name "$NAME-vcn" --lifecycle-state AVAILABLE --query 'data[0].id')
if [ -z "$VCN" ] || [ "$VCN" = "null" ]; then
  log "Creating VCN"
  VCN=$(q network vcn create -c "$C" --display-name "$NAME-vcn" --cidr-blocks '["10.0.0.0/16"]' \
    --dns-label a11yvcn --wait-for-state AVAILABLE --query data.id)
fi
log "VCN $VCN"

IGW=$(q network internet-gateway list -c "$C" --vcn-id "$VCN" --display-name "$NAME-igw" --query 'data[0].id')
if [ -z "$IGW" ] || [ "$IGW" = "null" ]; then
  log "Creating internet gateway"
  IGW=$(q network internet-gateway create -c "$C" --vcn-id "$VCN" --display-name "$NAME-igw" \
    --is-enabled true --wait-for-state AVAILABLE --query data.id)
fi

RT=$(q network vcn get --vcn-id "$VCN" --query 'data."default-route-table-id"')
"$OCI" network route-table update --rt-id "$RT" --force \
  --route-rules "[{\"destination\":\"0.0.0.0/0\",\"destinationType\":\"CIDR_BLOCK\",\"networkEntityId\":\"$IGW\"}]" \
  >>"$LOG" 2>&1

SL=$(q network vcn get --vcn-id "$VCN" --query 'data."default-security-list-id"')
tcp() { echo "{\"source\":\"0.0.0.0/0\",\"protocol\":\"6\",\"tcpOptions\":{\"destinationPortRange\":{\"min\":$1,\"max\":$1}}}"; }
INGRESS="[$(tcp 22),$(tcp 80),$(tcp 443),
 {\"source\":\"0.0.0.0/0\",\"protocol\":\"17\",\"udpOptions\":{\"destinationPortRange\":{\"min\":443,\"max\":443}}},
 {\"source\":\"0.0.0.0/0\",\"protocol\":\"1\",\"icmpOptions\":{\"type\":3,\"code\":4}}]"
"$OCI" network security-list update --security-list-id "$SL" --force \
  --ingress-security-rules "$INGRESS" \
  --egress-security-rules '[{"destination":"0.0.0.0/0","protocol":"all"}]' >>"$LOG" 2>&1

SUBNET=$(q network subnet list -c "$C" --vcn-id "$VCN" --display-name "$NAME-subnet" --query 'data[0].id')
if [ -z "$SUBNET" ] || [ "$SUBNET" = "null" ]; then
  log "Creating public subnet"
  SUBNET=$(q network subnet create -c "$C" --vcn-id "$VCN" --display-name "$NAME-subnet" \
    --cidr-block 10.0.0.0/24 --dns-label web --wait-for-state AVAILABLE --query data.id)
fi
log "Subnet $SUBNET"

# ---------- 2. Image + data centres ----------
IMAGE=$(q compute image list -c "$C" --operating-system "Canonical Ubuntu" --operating-system-version "24.04" \
  --shape VM.Standard.A1.Flex --sort-by TIMECREATED --sort-order DESC --query 'data[0].id')
log "Ubuntu 24.04 ARM image $IMAGE"
ADS=$(q iam availability-domain list -c "$C" --query 'join(`" "`, data[].name)')
log "Data centres: $ADS"

public_ip() {
  q compute instance list-vnics --instance-id "$1" --query 'data[0]."public-ip"'
}
done_with() {
  IP=$(public_ip "$1")
  log "SUCCESS. Server $1, public IP $IP"
  echo "$IP" >"$HOME/.oci/a11y-server-ip"
  osascript -e "display notification \"Public IP $IP\" with title \"Oracle server ready\" sound name \"Glass\"" 2>/dev/null
  exit 0
}

# ---------- 3. Retry loop ----------
round=0
while true; do
  round=$((round + 1))
  # Never create two: if a server already exists (e.g. an earlier try timed out), use it.
  EXISTING=$(q compute instance list -c "$C" --display-name "$NAME-server" \
    --query 'data[?"lifecycle-state"!=`TERMINATED` && "lifecycle-state"!=`TERMINATING`] | [0].id')
  if [ -n "$EXISTING" ] && [ "$EXISTING" != "null" ]; then
    log "Server exists, waiting for it to be RUNNING"
    "$OCI" compute instance get --instance-id "$EXISTING" >>"$LOG" 2>&1
    done_with "$EXISTING"
  fi

  for size in "2 12" "1 6"; do
    set -- $size
    for AD in $ADS; do
      OUT=$("$OCI" compute instance launch -c "$C" --availability-domain "$AD" \
        --shape VM.Standard.A1.Flex --shape-config "{\"ocpus\":$1,\"memoryInGBs\":$2}" \
        --image-id "$IMAGE" --subnet-id "$SUBNET" --assign-public-ip true \
        --boot-volume-size-in-gbs 50 --display-name "$NAME-server" \
        --ssh-authorized-keys-file "$SSH_PUB" \
        --wait-for-state RUNNING --query data.id --raw-output 2>&1)
      if [[ "$OUT" == *ocid1.instance.* ]]; then  # the id can come after "Action completed. Waiting…" lines
        log "Got $1 CPU / $2 GB in $AD"
        done_with "$(echo "$OUT" | grep -o 'ocid1.instance[^"[:space:]]*' | head -1)"
      fi
      reason=$(echo "$OUT" | grep -o '"message": "[^"]*"' | head -1)
      log "round $round, $1/$2 GB, ${AD##*:}: ${reason:-$OUT}"
      if echo "$OUT" | grep -qiE 'LimitExceeded|NotAuthorized|InvalidParameter'; then
        log "Not a capacity problem, stopping so it can be fixed."; exit 1
      fi
      sleep 10
    done
  done
  sleep "$WAIT_SECONDS"
done
