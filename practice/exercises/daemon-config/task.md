The Docker daemon reads its settings from `daemon.json`. You practise on a second engine that runs in a container, so your own stays as it is.

`daemon.json` in this folder should do the following, and it has a mistake in it.

- keep logs with the driver `local`
- make new networks from the range `10.200.0.0/16`, each with a `/24`
- give the engine the label `environment=lab`

1. Test the file without starting anything: `docker run --rm --entrypoint dockerd -v "$(pwd)/daemon.json:/etc/docker/daemon.json:ro" docker:29-dind --validate`
2. Repair and complete it.
3. Start the engine as `engine-b` from `docker:29-dind` in the background, with `--privileged` and your file mounted at `/etc/docker/daemon.json`.
4. Create a network called `probe` in it: `docker exec engine-b docker network create probe`

**Done when** `docker exec engine-b docker info` shows your settings, and `probe` has an address from your range.

Docs: [Daemon configuration file](https://docs.docker.com/engine/daemon/), [Options of dockerd](https://docs.docker.com/reference/cli/dockerd/)
