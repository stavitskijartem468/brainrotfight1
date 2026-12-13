#!/bin/sh
set -eu
cd /srv/brainrot-arena/releases
umask 022
case "${SSH_ORIGINAL_COMMAND:-}" in
  apk\ *)
    version=${SSH_ORIGINAL_COMMAND#apk }
    case "$version" in ''|*[!0-9]*) exit 2;; esac
    target="BrainrotArena-$version.apk"
    ;;
  manifest) target=latest.json ;;
  *) exit 2 ;;
esac
stage=$(mktemp .upload.XXXXXXXX)
trap 'rm -f -- "$stage"' EXIT
cat > "$stage"
chmod 644 "$stage"
if [ "$target" = latest.json ]; then
  mv -fT -- "$stage" "$target"
else
  ln -T -- "$stage" "$target"
fi
