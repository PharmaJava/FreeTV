#!/bin/sh
# FreeTV on a rooted LG: the Home button and turning the TV on open FreeTV.
# Homebrew Channel runs this at every boot (copied to /var/lib/webosbrew/init.d/60-freetv-home by FreeTV: Home Settings → Root).
# It changes nothing on the TV: it watches which app is in front and, when it is LG's home, opens FreeTV instead.
# The way out is the usual one: hold Home 2 s (the Home helper's stop marker is respected here too), or press Home twice in a row.
# Off: FreeTV → Home Settings → Root, or delete this file (and /var/lib/webosbrew/freetv-home-off makes it do nothing).
APP=com.gathin.tvhome
[ -d /media/developer/apps/usr/palm/applications/$APP ] || exit 0   # FreeTV uninstalled: nothing to do
[ -e /var/lib/webosbrew/freetv-home-off ] && exit 0
BLOCK=/media/developer/apps/usr/palm/applications/com.local.nativehome/state/blocked
# Installed the Developer Mode way, the Home helper (com.local.nativehome) already catches the Home button: it stays in charge.
[ -d /media/developer/apps/usr/palm/applications/com.local.nativehome ] && exit 0

if [ "$1" != watch ]; then
  # run-parts waits for its scripts: the watcher goes on by itself, without the boot script's open files.
  pkill -f "60-freetv-home [w]atch" 2>/dev/null
  pkill -f "luna-send -i luna://com.webos.applicationManager/[g]etForegroundAppInfo" 2>/dev/null
  setsid sh "$0" watch </dev/null >/dev/null 2>&1 200>&- &
  exit 0
fi

LOG=/tmp/freetv-home.log
log() { echo "$(date +%T) $*" >> $LOG; }
launch() { log "open FreeTV ($1)"; luna-send -n 1 luna://com.webos.applicationManager/launch "{\"id\":\"$APP\"}" >/dev/null 2>&1; }
front() { luna-send -n 1 luna://com.webos.applicationManager/getForegroundAppInfo '{}' 2>/dev/null | sed -n 's/.*"appId": *"\([^"]*\)".*/\1/p'; }

# The Home helper's stop (hold Home 2 s) counts while it is from this power-on and less than ten minutes old.
stopped() {
  [ -e "$BLOCK" ] || return 1
  now=$(date +%s); made=$(stat -c %Y "$BLOCK" 2>/dev/null || echo 0)
  up=$(cut -d. -f1 /proc/uptime); boot=$((now - up))
  [ "$made" -ge "$boot" ] && [ $((now - made)) -lt 600 ]
}

log "watching"
# Turning on (the TV up for less than 5 minutes): once it shows its first app, FreeTV, unless an app of the person's is already
# there. Turned on from Settings later, it leaves whatever is on screen alone.
if [ "$(cut -d. -f1 /proc/uptime)" -lt 300 ]; then
  n=0
  while [ $n -lt 90 ]; do fg=$(front); [ -n "$fg" ] && break; sleep 2; n=$((n + 1)); done
  case "$fg" in ""|com.webos.app.home|com.webos.app.livetv) stopped || launch boot ;; esac
fi

# Home: whenever LG's home comes to the front, FreeTV. A second Home within 3 s leaves LG's home (the way out).
while [ ! -e /var/lib/webosbrew/freetv-home-off ]; do
  last=0
  luna-send -i luna://com.webos.applicationManager/getForegroundAppInfo '{"subscribe":true}' 2>/dev/null | while IFS= read -r line; do
    case "$line" in
      *'"appId":"com.webos.app.home"'*|*'"appId": "com.webos.app.home"'*)
        now=$(date +%s)
        if [ $((now - last)) -ge 3 ] && ! stopped && [ ! -e /var/lib/webosbrew/freetv-home-off ]; then launch home; else log "LG home left alone"; fi
        last=$now ;;
    esac
  done
  log "subscription ended"
  sleep 5
done
