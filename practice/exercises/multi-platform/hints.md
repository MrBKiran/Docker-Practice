## 1
`FROM --platform=$BUILDPLATFORM golang:1.27-alpine AS build` keeps the compiler on your own platform.
## 2
BuildKit fills in `TARGETOS` and `TARGETARCH`. Declare them with `ARG TARGETOS TARGETARCH` in the stage that uses them.
## 3
Go makes a program for another platform with `GOOS=$TARGETOS GOARCH=$TARGETARCH go build`. The platforms go into one option, with a comma: `--platform linux/amd64,linux/arm64`.
