#!/bin/sh
set -eu
cd "$(dirname "$0")"
test "$(id -u)" = 0
file=/etc/caddy/brainrot-arena.caddy
grep -q '^brainrot-arena.oldpizzeria.ru {' "$file"
apt-get install -y --no-install-recommends python3-websockets
install -Dm644 server.py /opt/brainrot-pvp/server.py
install -Dm644 rankings.py /opt/brainrot-pvp/rankings.py
cat >/etc/systemd/system/brainrot-pvp.service <<'UNIT'
[Unit]
Description=Brainrot Arena PvP
After=network.target
[Service]
DynamicUser=yes
StateDirectory=brainrot-pvp
ExecStart=/usr/bin/python3 -B /opt/brainrot-pvp/server.py
Restart=on-failure
ProtectSystem=strict
ProtectHome=yes
NoNewPrivileges=yes
PrivateTmp=yes
MemoryMax=192M
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable brainrot-pvp
systemctl restart brainrot-pvp
sleep 1
systemctl is-active brainrot-pvp
backup=$(mktemp /etc/caddy/brainrot-pvp-backup.XXXXXXXX)
cp -p "$file" "$backup"
if ! grep -Fq 'handle /pvp {' "$file"; then
 sed -i '/^    handle {$/i\    handle /pvp {\n        reverse_proxy 127.0.0.1:18713\n    }' "$file"
fi
grep -q '127.0.0.1:18713' "$file"
if ! caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile || ! systemctl reload caddy; then
 cp -p "$backup" "$file"
 exit 1
fi
curl -fsS https://brainrot-arena.oldpizzeria.ru/latest.json
echo " Caddy backup $backup"
