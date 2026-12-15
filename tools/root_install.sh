#!/usr/bin/env bash
# Installs FreeTV on an LG TV rooted with Homebrew Channel, with no Developer Mode and no passphrase:
#
#   bash tools/root_install.sh <TV IP>
#
# install.sh calls it by itself when this computer has a root key for the TV (tools/root_secure.sh makes it), after building
# out/home from your config.properties. It packages FreeTV (home, store service, renewal service), copies the package to the TV over
# SSH, installs it as root and turns on FreeTV's Home watcher (Home and turning the TV on open FreeTV: Home Settings → Root).
# The Home helper of the Developer Mode install is not needed on a rooted TV. FREETV_ROOT_HOME=0 leaves the watcher off.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ $# -eq 1 ]] || { sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 1; }
IP="$1"; KEY="$HOME/.ssh/freetv_root_$IP"
tv() { ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=8 -o BatchMode=yes -i "$KEY" "root@$IP" "$@"; }
VERSION=$(python3 -c 'import json; print(json.load(open("home/appinfo.json"))["version"])')
[[ -d out/home ]] || python3 tools/build_home.py
[[ -d work/helper/renewal-service && -f work/helper/scripts/fix-store-package.py ]] || { echo 'Run FREETV_PREPARE_ONLY=1 bash install.sh <IP> first.' >&2; exit 1; }
command -v ares-package >/dev/null || { echo 'ares-package is not in the PATH (LG webOS CLI).' >&2; exit 1; }
tv 'test -d /media/developer/apps/usr/palm/services/org.webosbrew.hbchannel.service' || { echo "$IP has no Homebrew Channel root (or the key does not work)." >&2; exit 1; }

echo "== Packaging FreeTV $VERSION"
WORK=$(mktemp -d); trap 'rm -rf "$WORK"' EXIT
mkdir "$WORK/launcher"; cp -R out/home/. "$WORK/launcher/"
cp -R work/helper/renewal-service work/helper/scripts "$WORK/"
[[ -d store-service/node_modules/ssh2 ]] || (cd store-service && npm ci --omit=dev --ignore-scripts --no-audit --no-fund >/dev/null)
cp -R store-service "$WORK/store-service"
rm -rf "$WORK/store-service/state"; mkdir "$WORK/store-service/state"; touch "$WORK/store-service/state/.keep"
(cd "$WORK" && ares-package launcher renewal-service store-service -o dist >/dev/null && python3 scripts/fix-store-package.py "dist/com.gathin.tvhome_${VERSION}_all.ipk")
IPK="$WORK/dist/com.gathin.tvhome_${VERSION}_all.ipk"
if unzip -p "$IPK" data.tar.gz 2>/dev/null | tar -xzO 2>/dev/null | grep -q 'key.pem'; then echo 'A key is in the package: stopping.' >&2; exit 1; fi

echo '== Installing on the TV as root'
tv 'cat > /tmp/freetv.ipk' < "$IPK"
tv 'T=$(timeout -t 1 true 2>/dev/null && echo "timeout -t" || echo timeout); $T 300 luna-send -i luna://com.webos.appInstallService/dev/install "{\"id\":\"com.gathin.tvhome\",\"ipkUrl\":\"/tmp/freetv.ipk\",\"subscribe\":true}" 2>&1 | while read -r l; do
      case "$l" in *installed*) echo installed; break ;; *FAILED*|*\"returnValue\":false*) echo "failed: $l"; break ;; esac; done; rm -f /tmp/freetv.ipk' | tee "$WORK/result"
grep -q '^installed' "$WORK/result" || { echo 'The TV did not install it.' >&2; exit 1; }

if [[ "${FREETV_ROOT_HOME:-1}" == 1 ]]; then
  echo '== Home and turning the TV on open FreeTV'
  tv 'S=/media/developer/apps/usr/palm/services/com.gathin.tvhome.store/root/freetv-home.sh; D=/var/lib/webosbrew/init.d/60-freetv-home
      mkdir -p /var/lib/webosbrew/init.d && cp $S $D && chmod 755 $D && rm -f /var/lib/webosbrew/freetv-home-off && $D && echo on'
fi
tv 'luna-send -n 1 luna://com.webos.applicationManager/launch "{\"id\":\"com.gathin.tvhome\"}" >/dev/null' || true
cat <<EOF

Done: FreeTV $VERSION is on the TV (root, no Developer Mode). To leave it: press Home twice in a row.
Home Settings → Root has the rest: the TV's security, privacy, backups.
EOF
