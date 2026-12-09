#!/usr/bin/env bash
# For an LG TV rooted with Homebrew Channel (rootmy.tv): its root console only with a key of this computer, and the open doors shut.
#
#   bash tools/root_secure.sh <TV IP>
#
# Out of the box a rooted TV has a root telnet with no password and an SSH whose root password is "alpine": anyone on your network
# can take the TV. This script:
#   1. makes a key for this TV (~/.ssh/freetv_root_<IP>; it never leaves this computer, only its public half goes to the TV),
#   2. puts it on the TV, through SSH with the factory password (you type "alpine" once) or, when SSH is off, through telnet,
#   3. checks that the key works and only then locks the factory password and closes telnet (Homebrew Channel keeps both from then on).
# Undo: delete /home/root/.ssh/authorized_keys on the TV and turn telnet on again in Homebrew Channel's settings.
set -euo pipefail
[[ $# -eq 1 ]] || { sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit 1; }
IP="$1"
KEY="$HOME/.ssh/freetv_root_$IP"
OPTS=(-o StrictHostKeyChecking=accept-new -o ConnectTimeout=8)
open_port() { timeout 4 bash -c "exec 3<>/dev/tcp/$IP/$1" 2>/dev/null; }
with_key() { ssh "${OPTS[@]}" -o BatchMode=yes -i "$KEY" "root@$IP" "$@"; }

mkdir -p "$HOME/.ssh"; chmod 700 "$HOME/.ssh"
[[ -f "$KEY" ]] || ssh-keygen -q -t ed25519 -N '' -C freetv-root -f "$KEY"
PUB=$(cat "$KEY.pub")
ADD="mkdir -p /home/root/.ssh && chmod 700 /home/root/.ssh && (grep -qF '$PUB' /home/root/.ssh/authorized_keys 2>/dev/null || echo '$PUB' >> /home/root/.ssh/authorized_keys) && chmod 600 /home/root/.ssh/authorized_keys && echo key-added"

if with_key true 2>/dev/null; then
  echo '== The key already works.'
elif open_port 22; then
  echo '== Putting the key on the TV over SSH. Type the factory password (alpine) once:'
  ssh "${OPTS[@]}" -o PubkeyAuthentication=no "root@$IP" "$ADD"
elif open_port 23; then
  echo '== SSH is off: putting the key on the TV over telnet, and turning SSH on (key only).'
  python3 - "$IP" "$ADD; luna-send -n 1 luna://org.webosbrew.hbchannel.service/setConfiguration '{\"sshdEnabled\":true}'; mkdir -p /var/lib/webosbrew/sshd; /media/developer/apps/usr/palm/services/org.webosbrew.hbchannel.service/bin/dropbear -R" <<'PY'
import socket, sys, time
s = socket.create_connection((sys.argv[1], 23), timeout=10); s.settimeout(2)
def read():
    out = b''
    try:
        while True:
            d = s.recv(4096)
            if not d: break
            i = 0
            while i < len(d):   # refuse every telnet option
                if d[i] == 255 and i + 2 < len(d):
                    s.sendall(bytes([255, 254 if d[i+1] in (251, 252) else 252, d[i+2]])); i += 3; continue
                out += d[i:i+1]; i += 1
    except socket.timeout: pass
    return out.decode('utf-8', 'replace')
read(); s.sendall((sys.argv[2] + '\nexit\n').encode()); time.sleep(3); print(read()[-300:])
PY
  sleep 2
else
  echo "Neither SSH (22) nor telnet (23) answers on $IP: is the TV on and rooted?" >&2; exit 1
fi

with_key 'echo key-works' | grep -q key-works || { echo 'The key does not work: nothing else was changed.' >&2; exit 1; }
echo '== Key works. Locking the factory password and closing telnet.'
with_key 'sed -r "s/^root:[^:]*:/root:*:/" /etc/shadow > /tmp/shadow.locked && chmod 400 /tmp/shadow.locked && (grep -q " /etc/shadow " /proc/mounts && umount /etc/shadow; mount --bind /tmp/shadow.locked /etc/shadow);
  luna-send -n 1 luna://org.webosbrew.hbchannel.service/setConfiguration "{\"telnetDisabled\":true}" >/dev/null; touch /var/luna/preferences/webosbrew_telnet_disabled; pkill -f "bin/[t]elnetd"; true'
with_key 'echo still-in' | grep -q still-in && echo "Done. The console: ssh -i $KEY root@$IP"
