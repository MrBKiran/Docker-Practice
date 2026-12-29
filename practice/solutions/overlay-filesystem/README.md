# The overlay filesystem

```bash
docker ps --size --filter ancestor=atlas:1.0 --format '{{.Names}}: {{.Size}}'
for c in red green blue; do echo "$c: $(docker inspect -f '{{.Config.Cmd}}' $c)"; done
echo "red blue" > answer.txt
```

`blue` appended one letter and `red` only changed the permissions, and both copied all 20 MB. `green` only read.

```bash
docker run -d --name light --mount type=volume,source=atlas-data,target=/data atlas:1.0 \
  sh -c 'echo x >> /data/world.bin; sleep 3600'
sleep 1
docker ps --size --filter name=light --format '{{.Names}}: {{.Size}}'
```

**What to take away:** put databases and anything that writes a lot on a volume. It avoids the copying, and the data outlives the container. In a `Dockerfile`, use `COPY --chmod` instead of `COPY` and then `RUN chmod`, which stores the file twice.
