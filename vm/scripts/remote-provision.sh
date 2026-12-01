#!/usr/bin/env bash
# remote-provision.sh — runs INSIDE the guest (invoked by provision.sh
# over SSH as ctfbuilder, with sudo). Native build: the real Node.js
# app (app.js, no npm dependencies) + openssh-server, no Docker
# anywhere -- a direct translation of this box's own
# docker/entrypoint.sh (see
# ctf-orchestrator/boxes-src/domainzero-beginner-helpdesk/docker/).
# Idempotent. Flags are STATIC (release-secret-derived), same
# convention as every other Halcyon-series VM.
set -euo pipefail

: "${RELEASE_SECRET:?RELEASE_SECRET must be passed in (never hardcode it here -- this script is public)}"
export CTF_SECRET="$RELEASE_SECRET"
OPS_PASSWORD="Triage-Escalate-99!"  # fixed/narrative -- matches app.js's own constant, leaked via the auth-bypassed admin endpoint

flag() { python3 /tmp/generate_flags.py "$1"; }

echo "[*] Initializing Meridian Systems Helpdesk..."

echo "== Deploying the real app.js (no npm deps) =="
sudo mkdir -p /opt/app
sudo cp /tmp/app.js /opt/app/app.js
sudo cp /tmp/generate_flags.py /opt/app/generate_flags.py
python3 /tmp/generate_flags.py all-json | sudo tee /opt/app/flags.json >/dev/null

echo "== ops-triage account (also the SSH foothold, password reused from the leaked admin-endpoint credential) =="
sudo id -u ops-triage >/dev/null 2>&1 || sudo useradd -m -s /bin/bash ops-triage
echo "ops-triage:${OPS_PASSWORD}" | sudo chpasswd

echo "== SSH foothold flag + privesc hint =="
HOME_DIR="/home/ops-triage"
flag 7 | sudo tee "$HOME_DIR/user.txt" >/dev/null
sudo tee "$HOME_DIR/notes.txt" >/dev/null <<EOF
To-do:
- Stop reusing the admin-endpoint password as my own login.
- IT gave me passwordless sudo on 'vi' ages ago so I can edit configs
  without bugging ops for root. Never got around to asking for
  anything narrower.

Flag 8: $(flag 8)
EOF
sudo chown -R ops-triage:ops-triage "$HOME_DIR"
sudo chmod 600 "$HOME_DIR/user.txt"
sudo chmod 644 "$HOME_DIR/notes.txt"

echo "== A root-only file, reachable via the 'vi' GTFOBins trick (flag 9) =="
sudo mkdir -p /var/log
sudo tee /var/log/helpdesk-admin.log >/dev/null <<EOF
[audit] prototype-pollution report filed, still open
[audit] ops-triage password unchanged since onboarding

Flag 9: $(flag 9)
EOF
sudo chown root:root /var/log/helpdesk-admin.log
sudo chmod 600 /var/log/helpdesk-admin.log

echo "== sudoers: ops-triage may run 'vi' as root, no password =="
echo "ops-triage ALL=(ALL) NOPASSWD: /usr/bin/vi" | sudo tee /etc/sudoers.d/ops-triage >/dev/null
sudo chmod 440 /etc/sudoers.d/ops-triage

echo "== Final root flag =="
flag 10 | sudo tee /root/root.txt >/dev/null
sudo chmod 600 /root/root.txt

echo "== systemd unit for app.js (survives reboot, unlike a backgrounded &) =="
sudo tee /etc/systemd/system/helpdesk-app.service >/dev/null <<'EOF'
[Unit]
Description=Meridian Systems Helpdesk (Node.js)
After=network.target

[Service]
ExecStart=/usr/bin/node /opt/app/app.js
Restart=always
User=root

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable --now helpdesk-app.service

echo "== Enabling SSH password auth for ops-triage only (everyone else stays key-only) =="
sudo tee /etc/ssh/sshd_config.d/90-ops-triage-password-auth.conf >/dev/null <<'EOF'
Match User ops-triage
    PasswordAuthentication yes
EOF
sudo chmod 644 /etc/ssh/sshd_config.d/90-ops-triage-password-auth.conf
sudo sshd -t

echo "== Restarting ssh =="
sudo pkill -9 -f 'sshd: /usr/sbin/sshd -D \[listener\]' 2>/dev/null || true
sleep 1
sudo systemctl restart ssh
sudo systemctl enable ssh

echo "Done."
