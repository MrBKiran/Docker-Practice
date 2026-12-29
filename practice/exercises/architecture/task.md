The `docker` command does very little itself. It sends requests to the Docker daemon, which does the work. Talk to the daemon without the `docker` command, using `curl` and the daemon's socket.

1. Ask the daemon for its version at `http://localhost/version` through the socket `/var/run/docker.sock`. Save the answer as `version.json`.
2. Create a container called `built-by-api` from `alpine:3.25` that runs `echo hello from the API`. Send a `POST` to `/containers/create?name=built-by-api`.
3. Start it with a `POST` to `/containers/built-by-api/start`.
4. Now use `docker logs built-by-api` to see that the ordinary command finds your container too.

**Done when** the container has run and printed its line.

Docs: [Docker overview](https://docs.docker.com/get-started/docker-overview/), [Engine API](https://docs.docker.com/reference/api/engine/)
