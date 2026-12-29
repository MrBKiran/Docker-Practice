Some tools ask you to mount `/var/run/docker.sock` into their container. See for yourself what you give away.

1. Start `docker:29-cli` as `controller` in the background, running `sleep 3600`, with the socket mounted at the same path.
2. From inside `controller`, start a container called `made-from-inside` from `alpine:3.25`, running `sleep 3600`. Look for it with `docker ps` on your side.
3. Still from inside `controller`, read a file that belongs to the machine and not to the container: `/etc/hostname`. Save it on your side as `host.txt`. `controller` can't see that file, but it can start a container that can.

**Done when** `made-from-inside` runs next to `controller`, and `host.txt` holds the machine's name.

Docs: [Docker daemon attack surface](https://docs.docker.com/engine/security/#docker-daemon-attack-surface), [Protect the Docker daemon socket](https://docs.docker.com/engine/security/protect-access/)
