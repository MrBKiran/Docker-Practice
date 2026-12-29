Put the security lessons together. The image `fortress:1.0` is a small web app. It listens on port 8000, needs to write to `/tmp`, and needs nothing else. Run it in the background as `fortress`, so that an attacker who gets in can do as little as possible:

- reachable only from your own machine, on port 8080
- runs as user and group `10001`
- the whole file system is read-only, except `/tmp`, which is in memory
- no capabilities at all
- no program can gain more rights than it starts with
- 128 MB of memory and 50 processes at most

**Done when** the page works and every point holds.

Docs: [docker container run](https://docs.docker.com/reference/cli/docker/container/run/), [Docker security](https://docs.docker.com/engine/security/)
