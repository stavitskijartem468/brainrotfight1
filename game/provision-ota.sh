#!/bin/sh
set -eu
cd /home/pizza/brainrot-ota-stage
test "$(id -u)" = 0
test "$(ssh-keygen -l -f deploy.pub | wc -l)" = 1
if ! id brainrot-release >/dev/null 2>&1; then
  useradd --system --user-group --home-dir /srv/brainrot-arena --shell /bin/sh brainrot-release
fi
install -d -o root -g root -m 755 /srv/brainrot-arena /srv/brainrot-arena/.ssh
install -d -o brainrot-release -g brainrot-release -m 755 /srv/brainrot-arena/releases
install -o root -g root -m 755 receive-release.sh /srv/brainrot-arena/receive-release
printf 'restrict,command="/srv/brainrot-arena/receive-release" %s\n' "$(cat deploy.pub)" >/srv/brainrot-arena/.ssh/authorized_keys
chmod 644 /srv/brainrot-arena/.ssh/authorized_keys
install -o root -g root -m 644 brainrot-arena.caddy /etc/caddy/brainrot-arena.caddy
main=/etc/caddy/Caddyfile
backup=$(mktemp /etc/caddy/Caddyfile.brainrot-backup.XXXXXXXX)
cp -p "$main" "$backup"
if ! grep -Fxq 'import /etc/caddy/brainrot-arena.caddy' "$main"; then
  printf '\nimport /etc/caddy/brainrot-arena.caddy\n' >> "$main"
fi
if ! caddy validate --config "$main" --adapter caddyfile || ! systemctl reload caddy; then
  cp -p "$backup" "$main"
  exit 1
fi
for url in https://oldpizzeria.ru/ https://oldpizzeria.ru/vk/; do
  curl -fsS -o /dev/null -w '%{http_code} %{url_effective}\n' "$url"
done
