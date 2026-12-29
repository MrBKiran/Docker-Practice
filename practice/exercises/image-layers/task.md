Every instruction that changes files adds a layer, and a layer never gets smaller afterwards. This image deletes its big download, and still carries it.

1. Build the folder as `fat:1.0`: `docker build -t fat:1.0 .`
2. Look at its layers with `docker history fat:1.0`. Find the instruction that adds about 40 MB.
3. The next instructions use the download and then delete it. Change the `Dockerfile` so that the download never ends up in a layer.
4. Build the result as `slim:1.0`. It must still hold `/checksum.txt`.

**Done when** `slim:1.0` is more than 40 MB smaller than `fat:1.0`.

Docs: [Understanding image layers](https://docs.docker.com/get-started/docker-concepts/building-images/understanding-image-layers/)
