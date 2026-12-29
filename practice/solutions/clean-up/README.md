# Cleaning up

Look first:

```bash
docker ps -a --filter label=lab=clean-up
docker system df
```

The filter keeps `prune` away from everything that isn't part of this project:

```bash
docker container prune --force --filter label=lab=clean-up
docker image rm junk:1 junk:2
docker volume rm junk-data
```

**What to take away:** `prune` asks once and then removes everything that matches, and there is no undo. Filters and names keep you safe. Containers and images can be made again, but a volume holds data, so look twice before you remove one.
