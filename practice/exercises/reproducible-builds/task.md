Build the same code twice and you usually get two different images, because times are written into them. If the result were always the same, anybody could check that an image really comes from this code.

`build.sh` builds this folder without the cache and writes the image to the file you name: `./build.sh first.tar`

1. Run it twice and compare what `./digest.sh first.tar` and `./digest.sh second.tar` print.
2. The `Dockerfile` writes the time of the build into a file. Use the build argument `SOURCE_DATE_EPOCH` for that instead.
3. Change `build.sh` so that every time in the image comes from a fixed moment, `1767225600`, which is 1 January 2026.

**Done when** two runs of `build.sh` give the same digest.

Docs: [Reproducible builds](https://docs.docker.com/build/building/reproducible-builds/), [Image exporter options](https://docs.docker.com/build/exporters/oci-docker/)
