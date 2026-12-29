# Multi-stage builds

```bash
docker build -t big:1.0 .
```

```dockerfile file=Dockerfile
FROM golang:1.27-alpine AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /server .

FROM scratch
COPY --from=build /server /server
EXPOSE 8000
CMD ["/server"]
```

```bash
docker build -t small:1.0 .
docker image ls | grep -E 'big|small'
docker run -d --name small -p 8080:8000 small:1.0
sleep 1
curl -s localhost:8080
```

**What to take away:** a small image is quicker to pull and gives an attacker less to work with. `scratch` has no shell, so you can't `docker exec` into it. The lesson on namespaces shows how to debug it all the same.
