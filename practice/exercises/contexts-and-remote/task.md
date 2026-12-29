The `docker` command can control an engine on another machine. The container `remote-engine` plays that machine. It listens at `localhost:2376` and only talks to people with the right certificate, which you find in the folder `certs`.

1. Create a context called `lab-remote` for it, with the three files from `certs`.
2. Without switching to it for good, start a container called `over-there` on the remote engine, from `alpine:3.25`, running `sleep 3600`.
3. Compare `docker ps` with the same command for the remote engine.

**Done when** `over-there` runs on the remote engine and not on yours, and your own engine is still the one you normally use.

Docs: [Docker contexts](https://docs.docker.com/engine/manage-resources/contexts/), [Protect the Docker daemon socket](https://docs.docker.com/engine/security/protect-access/)
