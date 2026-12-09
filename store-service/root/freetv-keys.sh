#!/bin/sh
# FreeTV on a rooted LG: the remote's app buttons (Netflix, Prime Video, Disney+, Rakuten TV…) open the app you choose.
# Homebrew Channel runs this at every boot (copied to /var/lib/webosbrew/init.d/61-freetv-keys by FreeTV: Home Settings → Root).
# It changes nothing on the TV: when an app is opened BY ITS BUTTON (the TV says reason "hotKey"), it opens the chosen app instead
# and closes the other one. Opened from the app list, every app still opens as always.
# The choices: /var/lib/webosbrew/freetv-keys.conf, one "button's app id=app to open" per line (ui30=tv.stremioorigin.app).
# Off: the same rows in FreeTV, or delete the .conf (then this does nothing).
CONF=/var/lib/webosbrew/freetv-keys.conf
LOG=/tmp/freetv-keys.log
[ -d /media/developer/apps/usr/palm/applications/com.gathin.tvhome ] || exit 0   # FreeTV uninstalled: nothing to do
[ -s "$CONF" ] || exit 0

if [ "$1" != watch ]; then
  # run-parts waits for its scripts: the watcher goes on by itself, without the boot script's open files.
  pkill -f "61-freetv-keys [w]atch" 2>/dev/null
  pkill -f "luna-send -i luna://com.webos.applicationManager/[g]etAppLifeEvents" 2>/dev/null
  setsid sh "$0" watch </dev/null >/dev/null 2>&1 200>&- &
  exit 0
fi

log() { echo "$(date +%T) $*" >> $LOG; }
log "watching: $(tr '\n' ' ' < $CONF)"
while [ -s "$CONF" ]; do
  luna-send -i luna://com.webos.applicationManager/getAppLifeEvents '{"subscribe":true}' 2>/dev/null | while IFS= read -r line; do
    case "$line" in *'"event":"launch"'*'"reason":"hotKey"'*) ;; *) continue ;; esac
    from=$(echo "$line" | sed -n 's/.*"appId":"\([^"]*\)".*/\1/p')
    to=$(sed -n "s/^$from=\([a-zA-Z0-9._-]*\)$/\1/p" "$CONF" 2>/dev/null | head -1)
    [ -n "$from" ] && [ -n "$to" ] && [ "$to" != "$from" ] || continue
    luna-send -n 1 luna://com.webos.applicationManager/launch "{\"id\":\"$to\"}" >/dev/null 2>&1
    luna-send -n 1 luna://com.webos.applicationManager/closeByAppId "{\"id\":\"$from\"}" >/dev/null 2>&1
    log "button of $from: opened $to"
  done
  log "subscription ended"
  sleep 5
done
