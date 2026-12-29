# Client, daemon and registry

```bash
curl -sS --unix-socket /var/run/docker.sock http://localhost/version > version.json
```

This is what `docker create` sends for you:

```bash
curl -sS --unix-socket /var/run/docker.sock \
  -H 'Content-Type: application/json' \
  -d '{"Image": "alpine:3.25", "Cmd": ["echo", "hello from the API"]}' \
  'http://localhost/containers/create?name=built-by-api'
```

And this is `docker start`:

```bash
curl -sS --unix-socket /var/run/docker.sock -X POST http://localhost/containers/built-by-api/start
sleep 1
docker logs built-by-api
```

**What to take away:** `docker run` is `create` and `start` in one. Anything that can reach the socket can do everything the `docker` command can, which matters again in the lesson on the Docker socket.
