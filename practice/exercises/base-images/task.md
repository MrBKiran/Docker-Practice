The base image decides most of an image's size and what is inside it. Move this app to a smaller one, then pin it.

1. Build it as it is, as `report:slim`, and note its size.
2. Change the base image to `python:3.14-alpine`.
3. Pin it: add the digest to the `FROM` line, so that every build uses exactly this base. You keep the tag, so people can still read which version it is.
4. Build that as `report:alpine`.

**Done when** `report:alpine` is pinned by digest, is smaller than `report:slim`, and still works: `docker run --rm report:alpine`.

Docs: [Base images](https://docs.docker.com/build/building/base-images/), [Pin base image versions](https://docs.docker.com/build/building/best-practices/#pin-base-image-versions)
