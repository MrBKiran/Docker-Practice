# Multi-platform images

```dockerfile file=Dockerfile
FROM --platform=$BUILDPLATFORM golang:1.27-alpine AS build
ARG TARGETOS TARGETARCH
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -o /hello .

FROM scratch
COPY --from=build /hello /hello
CMD ["/hello"]
```

```bash
docker buildx build --platform linux/amd64,linux/arm64 -t anywhere:1.0 .
docker image ls --tree anywhere:1.0
docker run --rm anywhere:1.0
```

**What to take away:** everybody uses the same name, and Docker picks the right version. When a language can't build for another platform, Docker can emulate the other processor with QEMU. That needs no change in the `Dockerfile`, but it's much slower.
