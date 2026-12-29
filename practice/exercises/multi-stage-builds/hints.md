## 1
A `Dockerfile` can hold several `FROM` lines. Each one starts a new stage, and only the last stage ends up in your image.
## 2
Name the first stage with `FROM golang:1.27-alpine AS build`. Fetch from it with `COPY --from=build <path> <path>`.
## 3
`CGO_ENABLED=0 go build` makes a program that needs nothing else. It even runs in `FROM scratch`, the empty image.
