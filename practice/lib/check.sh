# The words that the check scripts are written in. Sourced by "lab check".
#
#   want "what should be true" "what to look at if it isn't" command [arguments]
#
# Checks run in order. After the first one that fails, the rest are only listed,
# because they usually depend on it.
LAB_FAILED=''

want() {
  local what=$1 tip=$2; shift 2
  if [ -n "$LAB_FAILED" ]; then printf ' %s·%s %s%s%s\n' "$D" "$N" "$D" "$what" "$N"; return; fi
  if "$@" >/dev/null 2>&1; then printf ' %s %s\n' "$OK" "$what"; return; fi
  LAB_FAILED=1
  printf ' %s %s\n   %s\n' "$NO" "$what" "$tip"
}
finish() { [ -z "$LAB_FAILED" ]; }

# -------------------------------------------------------------- comparing
eq()      { [ "$1" = "$2" ]; }
differ()  { [ "$1" != "$2" ]; }
empty()   { [ -z "$1" ]; }
filled()  { [ -n "$1" ]; }
has()     { grep -qiE -- "$2" <<<"$1"; }
lacks()   { ! grep -qiE -- "$2" <<<"$1"; }
atmost()  { [ "$1" -le "$2" ]; }
atleast() { [ "$1" -ge "$2" ]; }
not()     { ! "$@"; }

# -------------------------------------------------------------- files
is_file()    { [ -f "$1" ]; }
file_has()   { [ -f "$1" ] && grep -qiE -- "$2" "$1"; }
file_lacks() { [ -f "$1" ] && ! grep -qiE -- "$2" "$1"; }
# The Dockerfile without comments, with lines that end in \ joined up.
dockerfile() { sed -e '/^[[:space:]]*#/d' "${1:-Dockerfile}" 2>/dev/null | sed -e ':a' -e '/\\$/N; s/\\\n/ /; ta'; }
# answer.txt holds one word or number. Case and spaces around it don't matter.
answer()     { tr -d ' \t\r\n' <"${1:-answer.txt}" 2>/dev/null | tr '[:upper:]' '[:lower:]'; }

# -------------------------------------------------------------- Docker
insp()        { docker container inspect -f "$2" "$1" 2>/dev/null; }
running()     { [ "$(insp "$1" '{{.State.Running}}')" = true ]; }
gone()        { ! docker container inspect "$1"; }
exists()      { docker container inspect "$1"; }
image()       { docker image inspect "$1"; }
image_cfg()   { docker image inspect -f "$2" "$1" 2>/dev/null; }
volume()      { docker volume inspect "$1"; }
network()     { docker network inspect "$1"; }
on_network()  { has "$(insp "$1" '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}')" "(^| )$2( |$)"; }
healthy()     { local i; for i in $(seq 40); do [ "$(insp "$1" '{{.State.Health.Status}}')" = healthy ] && return; sleep 1; done; return 1; }
# The host port that a container's port is published on.
port_of()     { docker port "$1" "$2" 2>/dev/null | head -1 | sed 's/.*://'; }
size_mb()     { echo $(($(docker image inspect -f '{{.Size}}' "$1" 2>/dev/null || echo 0) / 1000000)); }
# The container of a Compose service: svc shop web
svc()         { docker ps -aq --filter "label=com.docker.compose.project=$1" --filter "label=com.docker.compose.service=$2" | head -1; }
svc_running() { running "$(svc "$1" "$2")"; }
# Runs a command in a throwaway container on a network: in_net shop-net wget -qO- http://api
in_net()      { local n=$1; shift; docker run --rm --network "$n" alpine:3.25 timeout 5 "$@"; }

# -------------------------------------------------------------- web pages
# Waits up to 8 seconds for a page to answer, and to hold a text if you give one.
page() {
  local i out
  for i in $(seq 8); do
    out=$(curl -fsS -m 5 "$1" 2>/dev/null) && { [ -z "${2:-}" ] || grep -qiE -- "$2" <<<"$out"; } && return
    sleep 1
  done
  return 1
}
no_page() { ! curl -sS -m 3 -o /dev/null "$1"; }
