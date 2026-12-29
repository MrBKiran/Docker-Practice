# Where a build ends up

```dockerfile file=Dockerfile
FROM golang:1.27-alpine AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /greet .

FROM scratch AS binary
COPY --from=build /greet /greet

FROM alpine:3.25
COPY --from=build /greet /usr/local/bin/greet
CMD ["greet"]
```

```bash
docker build --target binary --output type=local,dest=out .
./out/greet
docker build --output type=oci,dest=image.tar .
tar -tf image.tar | head
```

**What to take away:** with `type=local`, a `Dockerfile` becomes a clean build machine for any program. Everybody gets the same compiler, and nobody has to install it.
