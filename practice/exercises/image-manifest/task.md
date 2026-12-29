An image is a set of files with a table of contents. Take one apart by hand. The image `puzzle:1.0` once had a file `/message.txt`, which a later layer deleted. It's still in there.

1. Save the image as a file and unpack it: `docker save puzzle:1.0 -o puzzle.tar`, then `mkdir oci && tar -xf puzzle.tar -C oci`.
2. Follow the trail with `jq`: `index.json` names the manifest, and the manifest names a config and a list of layers. Each one is a file in `blobs/sha256/`.
3. Write the digest of the **config** into `answer.txt`.
4. Find the layer that holds `message.txt` and save the message as `message.txt`.

**Done when** you have both.

Docs: [containerd image store](https://docs.docker.com/engine/storage/containerd/), [docker image save](https://docs.docker.com/reference/cli/docker/image/save/)
