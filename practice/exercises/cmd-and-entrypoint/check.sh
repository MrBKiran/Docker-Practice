want "the image say:1.0 exists" "docker build -t say:1.0 ." image say:1.0
want "without a word it says Hello, world" "It says: $(docker run --rm say:1.0 2>&1 | head -1)" eq "$(docker run --rm say:1.0 2>/dev/null)" "Hello, world"
want "with a word it uses that word" "docker run --rm say:1.0 Docker says: $(docker run --rm say:1.0 Docker 2>&1 | head -1)" eq "$(docker run --rm say:1.0 Docker 2>/dev/null)" "Hello, Docker"
want "version.txt has the Alpine version" "Use --entrypoint to run cat instead of echo." eq "$(answer version.txt)" "$(docker run --rm alpine:3.25 cat /etc/alpine-release)"
