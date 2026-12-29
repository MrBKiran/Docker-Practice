# The life of a container

```bash
docker create --name made alpine:3.25 sleep 3600
docker run -d --name busy alpine:3.25 sleep 3600
docker run -d --name frozen alpine:3.25 sleep 3600
docker pause frozen
docker run --name finished alpine:3.25 true
docker ps -a
```

**What to take away:** a paused container still exists in memory and carries on with `docker unpause`. A stopped one has no process at all, and `docker start` runs its command from the beginning.
