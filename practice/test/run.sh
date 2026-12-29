#!/usr/bin/env bash
# Runs exercises from start to finish on the Docker engine, the way a learner would:
#   1. lab start     sets the exercise up
#   2. lab check     must say no, because nothing has been done yet
#   3. lab solution --apply   runs the worked solution, block by block
#   4. lab check     must say yes
#   5. lab clean     must leave nothing behind
#
#   practice/test/run.sh                 every exercise
#   practice/test/run.sh volumes bake    only these
#
# It uses a folder of its own, so it doesn't touch your work or your progress.
set -uo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
LAB=$ROOT/bin/lab
export LAB_WORK; LAB_WORK=${LAB_TEST_WORK:-$(mktemp -d)}
LOGS=${LAB_TEST_LOGS:-$(mktemp -d)}; mkdir -p "$LOGS"
[ $# -gt 0 ] || set -- $(grep -v -e '^#' -e '^[[:space:]]*$' "$ROOT/exercises/index.txt" | awk -F' *[|] *' '{print $3}')

# What is on the engine, apart from images and the networks Docker makes itself.
state() {
  docker ps -aq --no-trunc; docker volume ls -q; docker service ls -q 2>/dev/null
  docker network ls --format '{{.Name}}' | grep -v -e '^docker_gwbridge$' -e '^ingress$'
  docker context ls -q; docker buildx ls --format '{{.Builder.Name}}' | sort -u
  docker info -f '{{.Swarm.LocalNodeState}}'
}

bad=0
for id; do
  log=$LOGS/$id.log; result=ok; t=$SECONDS; before=$(state | sort)
  {
    "$LAB" clean "$id"; rm -rf "${LAB_WORK:?}/$id"
    if ! "$LAB" start "$id"; then result="setup failed"
    elif "$LAB" check "$id"; then result="passes before any work"
    elif ! "$LAB" solution "$id" --apply; then result="solution failed"
    elif ! "$LAB" check "$id"; then result="check fails after the solution"
    fi
    "$LAB" clean "$id"
    # Some things take a moment to go away by themselves, such as the tasks of a removed service.
    for _ in $(seq 20); do after=$(state | sort); [ "$before" = "$after" ] && break; sleep 1; done
    if [ "$result" = ok ] && [ "$before" != "$after" ]; then result="left something behind"; diff <(echo "$before") <(echo "$after"); fi
  } >"$log" 2>&1 </dev/null
  [ "$result" = ok ] || bad=$((bad + 1))
  printf '%-26s %4ss  %s\n' "$id" $((SECONDS - t)) "$result"
done
echo "$(($# - bad)) of $# passed. Logs: $LOGS"
[ "$bad" = 0 ]
