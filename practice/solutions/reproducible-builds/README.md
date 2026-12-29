# Reproducible builds

```dockerfile file=Dockerfile
FROM alpine:3.25
ARG SOURCE_DATE_EPOCH
RUN date -u -d "@$SOURCE_DATE_EPOCH" > /built-at
COPY app.txt /app.txt
CMD ["cat", "/built-at", "/app.txt"]
```

```sh file=build.sh
#!/bin/sh
# Usage: ./build.sh <file.tar>
docker buildx build --no-cache \
  --build-arg SOURCE_DATE_EPOCH=1767225600 \
  --provenance=false \
  --output "type=oci,dest=$1,rewrite-timestamp=true" .
```

```bash
sh ./build.sh first.tar
sh ./build.sh second.tar
sh ./digest.sh first.tar
sh ./digest.sh second.tar
```

**What to take away:** the times are only half of it. The inputs have to be fixed too: pin the base image by digest and use lock files for packages. In a real project, take the time from the last Git commit: `git log -1 --pretty=%ct`.
