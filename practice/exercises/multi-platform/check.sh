# Bytes 18 and 19 of a Linux program name the processor: 3e is amd64, b7 is arm64.
cpu() {
  local c f; f=$(mktemp); c=$(docker create --platform "linux/$1" anywhere:1.0 2>/dev/null) || return 1
  docker cp "$c:/hello" "$f" >/dev/null 2>&1; docker rm "$c" >/dev/null; od -An -tx1 -j18 -N1 "$f" | tr -d ' '
}
want "the compiler runs on your own platform" "FROM --platform=\$BUILDPLATFORM golang:1.27-alpine AS build" has "$(dockerfile)" 'FROM --platform=\$\{?BUILDPLATFORM'
want "anywhere:1.0 exists" "docker buildx build --platform linux/amd64,linux/arm64 -t anywhere:1.0 ." image anywhere:1.0
want "it has a version for linux/amd64" "docker image ls --tree shows the platforms." docker image inspect --platform linux/amd64 anywhere:1.0
want "it has a version for linux/arm64" "docker image ls --tree shows the platforms." docker image inspect --platform linux/arm64 anywhere:1.0
want "the amd64 version holds an amd64 program" "Pass GOARCH=\$TARGETARCH to go build." eq "$(cpu amd64)" 3e
want "the arm64 version holds an arm64 program" "Both versions hold the same program. Pass GOARCH=\$TARGETARCH to go build." eq "$(cpu arm64)" b7
