#!/usr/bin/env bash
# "lab doctor": looks at the things the exercises need, and says what to do when one is missing.
. "$(dirname "$0")/ui.sh"
dir=$(cd "$(dirname "$0")" && pwd)
bad=0
good() { printf ' %s %s\n' "$OK" "$1"; }
poor() { printf ' %s %s\n   %s\n' "$NO" "$1" "$2"; bad=1; }
# newer <version> <at least>
newer() { [ "$(printf '%s\n%s\n' "$2" "${1#v}" | sort -V | head -1)" = "$2" ]; }

for tool in docker curl jq tar; do
  command -v $tool >/dev/null || poor "$tool is missing" "Install it, for example with: sudo apt-get install $tool"
done
if ! err=$(docker info 2>&1 >/dev/null); then
  poor "the Docker engine doesn't answer" "$(tail -1 <<<"$err")"
  if [ "${LAB_ISOLATED:-}" = 1 ]; then echo "   Start it with: sudo /usr/local/share/docker-init.sh"
  else echo "   Is Docker Desktop running? In WSL, also switch on this Linux under Settings, Resources, WSL integration."; fi
  exit 1
fi

v=$(docker version -f '{{.Server.Version}}')
if newer "$v" 29.0; then good "Docker Engine $v"; else poor "Docker Engine $v is old" "The exercises are made for version 29 or newer."; fi
v=$(docker compose version --short 2>/dev/null)
if [ -n "$v" ] && newer "$v" 5.3; then good "Docker Compose $v"; else poor "Docker Compose ${v:-is missing}" "One exercise needs 5.3 or newer, for init containers."; fi
v=$(docker buildx version 2>/dev/null | awk '{print $2}')
if [ -n "$v" ]; then good "Buildx $v"; else poor "Buildx is missing" "Install the package docker-buildx-plugin."; fi
if docker info -f '{{.DriverStatus}}' | grep -q containerd; then good "containerd image store"
else poor "the engine uses the old image store" "The exercises multi-platform, attestations and image-manifest need the containerd image store: https://docs.docker.com/engine/storage/containerd/"; fi

free=$(docker run --rm alpine:3.25 df -Pk / 2>/dev/null | awk 'END {print int($4 / 1048576)}')
if [ "${free:-0}" -ge 5 ]; then good "$free GB of disk space free"; else poor "only ${free:-0} GB of disk space free" "docker system prune frees some. In the practice container, lab wipe starts clean."; fi
n=0; all=0
while read -r i; do all=$((all + 1)); docker image inspect "$i" >/dev/null 2>&1 && n=$((n + 1)); done < <(grep -v '^#' "$dir/images.txt")
if [ $n = $all ]; then good "all $all base images are here"; else say " · $n of $all base images are here. The others come when an exercise needs them, or now with: bash $dir/pull-images.sh"; fi
if [ "${LAB_ISOLATED:-}" = 1 ]; then good "this engine is only for practice"; else say " · this is your ordinary Docker engine. The lab only removes things that its exercises made."; fi
[ $bad = 0 ] && say "Everything is in order."
exit $bad
