#!/usr/bin/env bash
# Makes the "lab" command available in every terminal of the practice container.
set -e
root=$(cd "$(dirname "$0")/.." && pwd)
sudo ln -sf "$root/bin/lab" /usr/local/bin/lab
line="[ -f \"$root/lib/shell.sh\" ] && . \"$root/lib/shell.sh\""
for rc in "$HOME/.bashrc" "$HOME/.zshrc"; do
  grep -qsF "$line" "$rc" || echo "$line" >>"$rc"
done
echo "The lab command is ready."
