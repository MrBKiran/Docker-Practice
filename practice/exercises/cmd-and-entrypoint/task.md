Build an image that behaves like a command. Start from `alpine:3.25` and call it `say:1.0`.

- `docker run --rm say:1.0` prints `Hello, world`
- `docker run --rm say:1.0 Docker` prints `Hello, Docker`

Then get around it: without changing the image, use `say:1.0` to print the contents of `/etc/alpine-release`, and save that as `version.txt`.

**Done when** all three work.

Docs: [How CMD and ENTRYPOINT interact](https://docs.docker.com/reference/dockerfile/#understand-how-cmd-and-entrypoint-interact)
