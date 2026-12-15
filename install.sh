#!/usr/bin/env bash
# FreeTV installer for LG webOS TVs: ./install.sh <TV IP address>
#
# What it does, in order:
#   1. builds FreeTV's home screen from home/ and your config.properties,
#   2. downloads the Home button helper (Razdva122/clean-your-tv-lg-webos) at the exact version FreeTV was tested with,
#   3. fixes it for TVs that run Node 8 and for the return after Back, and puts FreeTV's home in it,
#   4. runs the helper's own installer, which asks for your TV's Developer Mode passphrase and installs everything.
# Run it again with the same IP to update. Nothing leaves your computer except what goes to your TV.
# On a TV rooted with Homebrew Channel, after bash tools/root_secure.sh <IP>, step 4 goes as root: no Developer Mode, no passphrase.
# (FREETV_PREPARE_ONLY=1 bash install.sh <IP> does steps 1 to 3 and stops, to check everything without touching the TV.
#  The Store's key and Stremio Claude always go with FreeTV.)
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$PWD"

HELPER_URL=https://github.com/Razdva122/clean-your-tv-lg-webos.git
HELPER_COMMIT=a5b4fdb6535911ba31a6507e92c1efdd4ef5f134

if [[ "${1:-}" == --help || "${1:-}" == -h || $# -ne 1 ]]; then
  sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'
  exit 0
fi
TV_IP="$1"

# Windows (Git Bash or WSL on /mnt/c): Python prints emoji titles in UTF-8 instead of failing on the cp1252 console, and git never
# stops to ask "Should I try again? (y/n)" when Windows holds a folder it is cleaning.
export PYTHONIOENCODING=utf-8 GIT_ASK_YESNO=false
# OneDrive locks folders it has just seen created, and the build deletes and makes many: inside it the install hangs or fails halfway.
case "$PWD" in
  *OneDrive*|*onedrive*)
    if [[ "${FREETV_ALLOW_ONEDRIVE:-}" != 1 ]]; then
      echo "FreeTV is inside a OneDrive folder ($PWD): OneDrive locks the folders the build makes and the install hangs." >&2
      echo 'Copy or clone FreeTV to a folder outside OneDrive (for example C:\Users\<you>\FreeTV) and run it from there.' >&2
      echo '(FREETV_ALLOW_ONEDRIVE=1 tries anyway.)' >&2
      exit 1
    fi ;;
esac

for tool in python3 node npm git; do
  if ! command -v "$tool" >/dev/null; then
    echo "Missing '$tool'. See the README (Requirements)." >&2
    [[ "$tool" == python3 && -n "${WINDIR:-}" ]] && echo 'In Git Bash, run it as  bash -l install.sh <IP>  so python3 is found.' >&2
    exit 1
  fi
done
[[ $(node -p 'Number(process.versions.node.split(".")[0])') -ge 20 ]] || { echo 'Node.js 20 or newer is needed on this computer.' >&2; exit 1; }
python3 -c 'import sys; sys.exit(sys.version_info < (3, 9))' || { echo 'Python 3.9 or newer is needed.' >&2; exit 1; }

echo '== 1/4 Building the home screen'
# The Custom tab's YouTube shortcuts and their cover pictures (needs the internet; without it the shortcuts have no picture).
python3 tools/kids_channels.py || echo '(Could not check the Custom tab channels: they are built without pictures.)'
python3 tools/build_home.py
[[ -d out/home ]] || exit 1

echo '== 2/4 Getting the Home button helper'
mkdir -p work
if [[ ! -d work/helper/.git ]]; then
  git clone --quiet "$HELPER_URL" work/helper
fi
git -C work/helper fetch --quiet origin 2>/dev/null || true
git -C work/helper checkout --quiet --force "$HELPER_COMMIT"
git -C work/helper clean --quiet -fdx -e .venv -e build -e .lgtv-key.json -e dist

echo '== 3/4 Putting FreeTV in the helper'
# The store service (store-service/) has one dependency, an SSH library in plain JavaScript; the lock file pins it.
(cd store-service && npm ci --omit=dev --ignore-scripts --no-audit --no-fund >/dev/null)
# Fixes for the helper (see tools/patch_helper.py): it must run on TVs with Node 8, it must come back to FreeTV when an app
# exits and LG's home covers it again, and FreeTV's store service goes in the same package as FreeTV's home.
python3 tools/patch_helper.py work/helper
# FreeTV's home screen replaces the helper's own launcher (the helper opens the app id com.gathin.tvhome).
find work/helper/launcher -mindepth 1 -delete
cp -R out/home/. work/helper/launcher/

if [[ "${FREETV_PREPARE_ONLY:-}" == 1 ]]; then
  echo 'Prepared (FREETV_PREPARE_ONLY=1): nothing was installed on the TV.'
  exit 0
fi

# A TV rooted with Homebrew Channel, and this computer has its root key (tools/root_secure.sh): no Developer Mode, no passphrase.
# FREETV_ROOT=0 installs the Developer Mode way anyway.
if [[ "${FREETV_ROOT:-1}" == 1 && -f "$HOME/.ssh/freetv_root_$TV_IP" ]] &&
   ssh -o ConnectTimeout=8 -o BatchMode=yes -i "$HOME/.ssh/freetv_root_$TV_IP" "root@$TV_IP" 'test -d /media/developer/apps/usr/palm/services/org.webosbrew.hbchannel.service' 2>/dev/null; then
  echo '== 4/4 This TV is rooted: installing as root (no Developer Mode)'
  exec bash "$ROOT/tools/root_install.sh" "$TV_IP"
fi

echo '== 4/4 Installing on the TV (it will ask for the Developer Mode passphrase)'
cd work/helper
chmod +x install.sh
./install.sh "$TV_IP"

echo
echo '== The Store on the TV (always: it is part of FreeTV)'
# FreeTV's Store installs and updates apps from the TV itself. For that the TV's store service needs the key of this TV's
# Developer Mode (the one this computer already uses): it is copied, over the encrypted SSH session, to a folder only that
# service reads. Without it the Store shows the apps but can never install one, so it always goes (the web installer does the same).
# It can be taken back any time with:  node tools/provision_store.js <TV IP> --forget
STORE=ok STREMIO=ok
(cd "$ROOT" && node tools/provision_store.js "$TV_IP") || { STORE=failed; echo '!! The Store could not get its key (everything else is installed): run this again. See docs/COMUNIDAD.md.'; }

echo
echo '== Stremio Claude, our Stremio, comes with FreeTV'
# The newest release of github.com/PharmaJava/webos, checked against its SHA-256, installed with the same Developer Mode session.
(cd "$ROOT" && node tools/install_stremio.js "$TV_IP") || { STREMIO=failed; echo '!! Stremio Claude could not be installed (FreeTV is): run this again, or install it from the Store on the TV.'; }

echo
echo '== Summary'
echo '  [ok] FreeTV and the Home button'
[[ "$STORE" == ok ]] && echo '  [ok] The Store' || echo '  [FAILED] The Store: it shows the apps but cannot install them. Run this again.'
[[ "$STREMIO" == ok ]] && echo '  [ok] Stremio Claude' || echo '  [FAILED] Stremio Claude: run this again.'
if [[ "$STORE" != ok || "$STREMIO" != ok ]]; then
  echo
  echo 'FreeTV is installed, but not all of it: see the lines marked !! above.'
  exit 2
fi

cat <<'EOF'

Done. On the TV: open an app and press Home, or turn the TV off and on again.
If something looks wrong, hold the Home button for 2 seconds to go back to LG's home screen.
EOF
