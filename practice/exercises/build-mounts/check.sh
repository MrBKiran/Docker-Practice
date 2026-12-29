reuse() {
  local t; t=$(mktemp -d); cp -R . "$t/"
  docker build -q -t cached-app:check "$t" || return 1
  echo "# another list $RANDOM$RANDOM" >>"$t/requirements.txt"
  docker build --progress=plain -t cached-app:check "$t" >"$t/log" 2>&1 && grep -q 'Using cached' "$t/log" && ! grep -q 'Downloading flask' "$t/log"
}
want "the Dockerfile has a cache mount for pip" "RUN --mount=type=cache,target=/root/.cache/pip ..." has "$(dockerfile)" 'RUN.*--mount=type=cache,[^ ]*target=/root/\.cache/pip'
want "the image cached-app:1.0 works" "docker build -t cached-app:1.0 . and docker run --rm cached-app:1.0" has "$(docker run --rm cached-app:1.0 2>&1)" 'Flask .* is ready'
want "requirements.txt isn't in the image" "Lend it to the step with --mount=type=bind instead of COPY." empty "$(docker run --rm cached-app:1.0 find / -name requirements.txt -not -path '/proc/*' 2>/dev/null)"
want "the download cache isn't in the image" "The cache belongs in the cache mount." empty "$(docker run --rm cached-app:1.0 find /root/.cache/pip -type f 2>/dev/null)"
want "a changed list uses the kept downloads" "I changed requirements.txt in a copy, and pip downloaded Flask again. Is --no-cache-dir still there?" reuse
docker image rm cached-app:check >/dev/null 2>&1
