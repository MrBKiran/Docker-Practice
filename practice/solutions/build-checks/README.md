# Build checks

```bash
docker build --check . || true
```

```dockerfile file=Dockerfile
FROM alpine:3.25 AS base
LABEL org.opencontainers.image.authors="somebody@example.com"
ENV GREETING=Hello
WORKDIR /app
COPY run.sh .

FROM base
CMD ["sh", "run.sh"]
```

```bash
docker build --check .
docker build -t checked:1.0 .
docker run --rm checked:1.0
```

**What to take away:** a normal build runs these checks too, and only warns. In a pipeline you can make the build fail with a line at the top of the `Dockerfile`: `# check=error=true`.
