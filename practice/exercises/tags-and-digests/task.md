A tag is a label that can be moved to another image at any time. A digest names one exact image, for good.

1. Give the image `alpine:3.25` two more names: `mybase:3.25` and `mybase:stable`.
2. Find the digest of `alpine:3.25`. It starts with `sha256:`. Write it into `answer.txt`.
3. Start a container called `pinned` in the background that runs `sleep 3600`. Name its image by digest instead of by tag: `alpine@sha256:...`

**Done when** all three names point to the same image and `pinned` runs from the digest.

Docs: [docker image tag](https://docs.docker.com/reference/cli/docker/image/tag/), [Pull by digest](https://docs.docker.com/reference/cli/docker/image/pull/#pull-an-image-by-digest-immutable-identifier)
