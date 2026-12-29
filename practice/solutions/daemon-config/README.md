# Configuring the daemon

```json file=daemon.json
{
  "log-driver": "local",
  "default-address-pools": [
    { "base": "10.200.0.0/16", "size": 24 }
  ],
  "labels": ["environment=lab"]
}
```

```bash
docker run --rm --entrypoint dockerd -v "$(pwd)/daemon.json:/etc/docker/daemon.json:ro" docker:29-dind --validate
docker run -d --name engine-b --privileged \
  -v "$(pwd)/daemon.json:/etc/docker/daemon.json:ro" docker:29-dind
until docker exec engine-b docker info > /dev/null 2>&1; do sleep 1; done
docker exec engine-b docker info -f '{{.LoggingDriver}} {{.Labels}}'
docker exec engine-b docker network create probe
docker exec engine-b docker network inspect -f '{{range .IPAM.Config}}{{.Subnet}}{{end}}' probe
```

**What to take away:** always validate before you restart a real daemon, because with a broken file it doesn't start at all. On a normal Linux machine the file is `/etc/docker/daemon.json`. In Docker Desktop you edit it under Settings, Docker Engine.
