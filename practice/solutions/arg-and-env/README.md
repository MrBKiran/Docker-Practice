# Build arguments and variables

```dockerfile file=Dockerfile
FROM alpine:3.25
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION
LABEL org.opencontainers.image.version=$APP_VERSION
CMD ["sh", "-c", "echo I am version ${APP_VERSION:-unknown}"]
```

```bash
docker build --build-arg APP_VERSION=1.0 -t versioned:1.0 .
docker build --build-arg APP_VERSION=2.0 -t versioned:2.0 .
docker run --rm versioned:1.0
docker run --rm versioned:2.0
```

**What to take away:** `docker run -e APP_VERSION=...` can still change the `ENV` value later, but the label stays. Never pass a password as a build argument, because `docker history` shows it. The lesson on build secrets has the right way.
