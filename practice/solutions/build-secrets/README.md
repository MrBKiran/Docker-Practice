# Secrets during a build

```bash
docker build --build-arg TOKEN=blue-heron-7 -t leaky:1.0 .
docker history --no-trunc leaky:1.0 | grep -o 'TOKEN=[a-z0-9-]*' | head -1
printf 'blue-heron-7' > token.txt
```

```dockerfile file=Dockerfile
FROM alpine:3.25
WORKDIR /app
COPY fetch.sh .
RUN --mount=type=secret,id=token,env=TOKEN ./fetch.sh
CMD ["cat", "/app/private.txt"]
```

```bash
docker build --secret id=token,src=token.txt -t sealed:1.0 .
docker history --no-trunc sealed:1.0 | grep blue-heron-7 || echo "no token in the history"
docker run --rm sealed:1.0
```

**What to take away:** a secret mount only exists during its one step and never becomes part of a layer. For private Git repositories there is `--mount=type=ssh`, which lends the build your SSH agent instead of a key.
