# RUN, CMD and ENTRYPOINT

```dockerfile file=Dockerfile
FROM alpine:3.25
ENTRYPOINT ["echo", "Hello,"]
CMD ["world"]
```

```bash
docker build -t say:1.0 .
docker run --rm say:1.0
docker run --rm say:1.0 Docker
docker run --rm --entrypoint cat say:1.0 /etc/alpine-release > version.txt
```

**What to take away:** `RUN` happens while you build. `CMD` is a default that is easy to replace, which suits most apps. Add `ENTRYPOINT` when the image *is* a tool and the words after it are its arguments.
