A container reads files straight from the image's layers. When it changes one, the whole file is first copied up into the container's own layer. Three containers were started from `atlas:1.0`, which holds the 20 MB file `/data/world.bin`. Each did something else with it.

1. Find out which containers now carry a full copy of the file. Write their names into `answer.txt`, separated by spaces.
2. Look at what each one did: `docker inspect -f '{{.Config.Cmd}}' red`, and the same for `green` and `blue`. One of them may surprise you.
3. Start a container called `light` from `atlas:1.0` that appends to the file and doesn't carry a copy in its layer, because `/data` is a volume called `atlas-data`. Use the command `sh -c 'echo x >> /data/world.bin; sleep 3600'` and run it in the background.

**Done when** your answer is right, and the layer of `light` stays almost empty.

Docs: [OverlayFS storage driver](https://docs.docker.com/engine/storage/drivers/overlayfs-driver/), [Copy-on-write](https://docs.docker.com/engine/storage/drivers/#the-copy-on-write-cow-strategy)
