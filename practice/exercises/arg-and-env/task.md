Build two versions of an image from one `Dockerfile`. A build argument (`ARG`) only exists while you build. A variable (`ENV`) stays in the image. You need both.

Change the `Dockerfile` so that:

- a build argument `APP_VERSION` sets the version, and it is `dev` when nobody gives one
- a running container sees the version in the environment variable `APP_VERSION`
- the image has the label `org.opencontainers.image.version` with the same value

Then build `versioned:1.0` with version `1.0`, and `versioned:2.0` with version `2.0`.

**Done when** each image prints its own version.

Docs: [Build variables](https://docs.docker.com/build/building/variables/)
