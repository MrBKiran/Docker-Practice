#!/usr/bin/env bash
# Downloads the images that the exercises start from, so that you don't wait for them later.
cd "$(dirname "$0")" || exit 1
for _ in $(seq 60); do docker info >/dev/null 2>&1 && break; sleep 1; done
missed=0
while read -r image; do
  if docker image inspect "$image" >/dev/null 2>&1 || docker pull -q "$image" >/dev/null 2>/tmp/lab-pull-error; then
    echo "ready: $image"
  else
    missed=$((missed + 1)); echo "not yet: $image  ($(tail -1 /tmp/lab-pull-error))"
  fi
done < <(grep -v '^#' images.txt)
if [ "$missed" -gt 0 ]; then
  echo "$missed images are missing. That's no problem: Docker downloads each one when an exercise needs it."
  echo "If it says \"too many requests\", sign in with \"docker login\" (free) or wait a few hours."
else
  echo "All images are ready. Start with: lab start"
fi
