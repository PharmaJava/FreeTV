#!/usr/bin/env bash
# Backups of a rooted LG TV (the ones FreeTV makes: Home Settings → Root → TV backup), from this computer.
#
#   bash tools/root_backup.sh <TV IP>                 lists the backups on the TV
#   bash tools/root_backup.sh <TV IP> make            makes one now
#   bash tools/root_backup.sh <TV IP> pull            copies them to backups/<IP>/ on this computer
#   bash tools/root_backup.sh <TV IP> restore <file>  puts one back (asks first; then the TV restarts)
#
# A backup holds the TV's preferences (/var/luna/preferences), the startup scripts and Homebrew Channel's settings (/var/lib/webosbrew),
# FreeTV's data (never its Developer Mode key), LG's settings database (/var/db) and the list of apps. Restore puts back the first
# three only: LG's database is kept for reference, writing it over a running TV could break it.
# Needs the key that tools/root_secure.sh makes (~/.ssh/freetv_root_<IP>).
set -euo pipefail
cd "$(dirname "$0")/.."
[[ $# -ge 1 ]] || { sed -n '2,14p' "$0" | sed 's/^# \{0,1\}//'; exit 1; }
IP="$1"; WHAT="${2:-list}"
KEY="$HOME/.ssh/freetv_root_$IP"
[[ -f "$KEY" ]] || { echo "No key for $IP: run bash tools/root_secure.sh $IP first." >&2; exit 1; }
tv() { ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=8 -o BatchMode=yes -i "$KEY" "root@$IP" "$@"; }
DIR=/media/developer/freetv-backups
STATE=/media/developer/apps/usr/palm/services/com.gathin.tvhome.store/state

case "$WHAT" in
  list) tv "ls -l $DIR/ 2>/dev/null | grep freetv- || echo 'No backups on the TV yet.'" ;;
  make)
    tv "set -e; mkdir -p $DIR; F=$DIR/freetv-\$(date +%Y%m%d-%H%M%S).tar.gz
        luna-send -n 1 luna://com.webos.applicationManager/listApps '{}' > /tmp/freetv-apps.json
        echo ${STATE#/}/key.pem > /tmp/freetv-backup-skip
        tar -czf \$F -X /tmp/freetv-backup-skip /var/luna/preferences /var/lib/webosbrew $STATE /tmp/freetv-apps.json /var/db 2>/dev/null || [ -s \$F ]
        rm -f /tmp/freetv-apps.json /tmp/freetv-backup-skip; ls -t $DIR/freetv-*.tar.gz | tail -n +4 | xargs rm -f; ls -l \$F" ;;
  pull)
    mkdir -p "backups/$IP"
    for f in $(tv "ls $DIR/freetv-*.tar.gz 2>/dev/null" || true); do
      n=$(basename "$f"); [[ -s "backups/$IP/$n" ]] && continue
      tv "cat $f" > "backups/$IP/$n.part" && mv "backups/$IP/$n.part" "backups/$IP/$n" && echo "copied $n"
    done
    ls -l "backups/$IP" ;;
  restore)
    FILE="${3:-}"; [[ -s "$FILE" ]] || { echo 'Which file? bash tools/root_backup.sh <IP> restore backups/<IP>/freetv-….tar.gz' >&2; exit 1; }
    echo "This puts back the TV's preferences, startup scripts and FreeTV's data from $(basename "$FILE"), then restarts the TV."
    read -r -p 'Go ahead? [y/N] ' a; case "$a" in [yYsS]*) ;; *) echo 'Nothing changed.'; exit 0 ;; esac
    tv "cat > /tmp/freetv-restore.tar.gz" < "$FILE"
    tv "set -e; cd /; tar -xzf /tmp/freetv-restore.tar.gz var/luna/preferences var/lib/webosbrew ${STATE#/} 2>/dev/null || true; rm -f /tmp/freetv-restore.tar.gz; sync; echo restored"
    tv "luna-send -n 1 luna://com.webos.service.sleep/shutdown/machineReboot '{\"reason\":\"remoteKey\"}'" >/dev/null || true
    echo 'Restored; the TV is restarting.' ;;
  *) echo "Unknown: $WHAT (list, make, pull, restore)" >&2; exit 1 ;;
esac
