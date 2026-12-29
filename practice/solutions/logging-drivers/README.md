# Logging drivers

```bash
docker run -d --name chatty --log-driver json-file --log-opt max-size=1m --log-opt max-file=3 \
  alpine:3.25 sh -c 'while true; do date; sleep 1; done'
docker run -d --name compact --log-driver local \
  alpine:3.25 sh -c 'while true; do date; sleep 1; done'
docker run -d --name silent-one --log-driver none \
  alpine:3.25 sh -c 'while true; do date; sleep 1; done'
```

```bash
sleep 2
docker logs --tail 1 chatty
docker logs --tail 1 compact
docker logs silent-one 2> error.txt || true
cat error.txt
```

**What to take away:** set this once for the whole daemon in `daemon.json`, so that nobody has to remember it. That's the next lesson. It only counts for containers made after the change.
