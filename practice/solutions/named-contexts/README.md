# Named contexts and build targets

```bash
sed -i 's|^COPY ../shared/brand.txt .|COPY --from=shared brand.txt .|' app/Dockerfile
docker build --build-context shared=shared -t branded:1.0 app
docker build --build-context shared=shared --target test -t branded:test app
docker run --rm branded:1.0
```

**What to take away:** a named context can also be a Git address, an image (`docker-image://alpine:3.25`) or another build. It can even replace a base image from outside: `--build-context alpine:3.25=docker-image://my-alpine:1` changes what `FROM alpine:3.25` means for that build.
