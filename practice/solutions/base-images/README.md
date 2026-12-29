# Choosing a base image

```bash
docker build -t report:slim .
digest=$(docker buildx imagetools inspect python:3.14-alpine --format '{{.Manifest.Digest}}')
sed -i "s|^FROM .*|FROM python:3.14-alpine@$digest|" Dockerfile
head -1 Dockerfile
docker build -t report:alpine .
docker run --rm report:alpine
docker image ls | grep report
```

**What to take away:** Alpine is small because it uses another C library (musl) than Debian and Ubuntu (glibc). Most things work, but some ready-made packages don't, so test before you switch. A pinned base image also stops getting security fixes, so somebody or some tool has to move the digest forward.
