# Layers and copy-on-write

```bash
docker build -t fat:1.0 .
docker history fat:1.0
```

The `dd` line adds the 40 MB. The `rm` line adds a layer that only says "this file is gone". So download, use and delete in one step:

```dockerfile file=Dockerfile
FROM alpine:3.25
RUN dd if=/dev/urandom of=/tmp/download.bin bs=1M count=40 \
    && sha256sum /tmp/download.bin > /checksum.txt \
    && rm /tmp/download.bin
CMD ["cat", "/checksum.txt"]
```

```bash
docker build -t slim:1.0 .
docker history slim:1.0
docker image ls | grep -E 'fat|slim'
```

**What to take away:** the same goes for secrets. A password that you copy in and delete later can still be read from the layer that brought it in.
