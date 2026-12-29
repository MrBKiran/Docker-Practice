# Project: from code to a running stack

```dockerfile file=app/Dockerfile
FROM python:3.14-alpine AS base
WORKDIR /app
COPY server.py .

FROM base AS test
COPY test_server.py .
RUN python -m unittest -v

FROM base
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION
USER nobody
EXPOSE 8000
HEALTHCHECK --interval=2s --timeout=2s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1:8000/health || exit 1
CMD ["python", "server.py"]
```

```yaml file=stack.yaml
services:
  api:
    image: localhost:5000/ship:${VERSION:?set VERSION}
    ports:
      - "8080:8000"
    secrets:
      - ship_key
    deploy:
      replicas: 3
      resources:
        limits:
          memory: 64M
      update_config:
        parallelism: 1
        order: start-first
        failure_action: rollback
        monitor: 8s

secrets:
  ship_key:
    file: ./ship_key.txt
```

```bash file=deploy.sh
#!/usr/bin/env bash
# Tests, builds, pushes and deploys the stack "ship". Usage: bash deploy.sh <version>
set -euo pipefail

export VERSION=${1:?Usage: bash deploy.sh <version>}
image=localhost:5000/ship:$VERSION

echo "== tests"
docker build --target test app

echo "== image"
docker build --build-arg APP_VERSION="$VERSION" -t "$image" app
docker push "$image"

echo "== deploy"
docker stack deploy -c stack.yaml ship

for _ in $(seq 90); do
  sleep 1
  state=$(docker service inspect -f '{{with .UpdateStatus}}{{.State}}{{end}}' ship_api)
  case $state in
    rollback* | paused) echo "Version $VERSION didn't come up. The stack went back."; exit 1 ;;
    updating) continue ;;
  esac
  up=$(docker service ps ship_api --filter desired-state=running --format '{{.Image}} {{.CurrentState}}' |
    grep -c "^$image Running" || true)
  [ "$up" = 3 ] && { echo "Version $VERSION is running."; exit 0; }
done
echo "Version $VERSION isn't up after 90 seconds."
exit 1
```

```bash
printf 'any-text-you-like' > ship_key.txt
bash deploy.sh 1.0
bash deploy.sh 1.1
docker stack ps ship --filter desired-state=running
```

**What to take away:** you now have the whole way in one command, and a mistake stops at the first gate that catches it: the tests, the build, or the health check of the new copy. With a real registry and more machines, only the names change.
