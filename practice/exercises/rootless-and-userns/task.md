In a normal container, root is the same user number (0) as root on the machine. With user namespaces, Docker shifts the numbers: root inside becomes a powerless number outside. That's a setting of the daemon, so you start a second Docker engine for it, inside a container.

1. Start the engine: `docker run -d --name remapped --privileged docker:29-dind --userns-remap=default`. Give it about 10 seconds.
2. It has no images yet. Hand it one of yours: `docker save alpine:3.25 | docker exec -i remapped docker load`
3. In that engine, start a container called `inner` from `alpine:3.25`, running `sleep 3600`. Put `docker exec remapped` in front of the command.
4. Inside `inner`, `id -u` says 0. Find out which user number its process has outside, in `remapped`, and write it into `answer.txt`.

**Done when** `inner` runs, and you know its real number.

Docs: [Isolate containers with a user namespace](https://docs.docker.com/engine/security/userns-remap/), [Rootless mode](https://docs.docker.com/engine/security/rootless/)
