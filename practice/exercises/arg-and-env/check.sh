runs() { docker run --rm "versioned:$1" 2>/dev/null; }
want "versioned:1.0 says it is version 1.0" "It says: $(runs 1.0)" eq "$(runs 1.0)" "I am version 1.0"
want "versioned:2.0 says it is version 2.0" "It says: $(runs 2.0)" eq "$(runs 2.0)" "I am version 2.0"
want "both carry the label" "LABEL org.opencontainers.image.version=\$APP_VERSION" \
  eq "$(image_cfg versioned:1.0 '{{index .Config.Labels "org.opencontainers.image.version"}}') $(image_cfg versioned:2.0 '{{index .Config.Labels "org.opencontainers.image.version"}}')" "1.0 2.0"
want "without a build argument the version is dev" "Give ARG a default: ARG APP_VERSION=dev" \
  eq "$(docker build -q -t versioned:check . >/dev/null 2>&1; runs check)" "I am version dev"
docker image rm versioned:check >/dev/null 2>&1
