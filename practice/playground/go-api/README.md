# go-api

A Go web server on port 8000. Build it with `CGO_ENABLED=0 go build -o /server .` in `golang:1.27-alpine`.

Things to try:

- Get the image below 10 MB.
- Build it for `linux/arm64` as well.
- Run it with a read-only file system and no capabilities.
- Get only the program out of the build, without an image.
