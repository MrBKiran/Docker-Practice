On a network that you made, containers find each other by name. On Docker's default network they don't. The container `api` is on the default one now.

1. Create a network called `chat-net`.
2. Connect the running container `api` to it, and give it the extra name `backend` there. Don't stop or replace `api`.
3. Start `alpine:3.25` as `client` on `chat-net`, running `sleep 3600`.
4. From `client`, open `http://api` and `http://backend`.

**Done when** both names work from `client`, and `api` never stopped.

Docs: [Networking, DNS services](https://docs.docker.com/engine/network/), [docker network connect](https://docs.docker.com/reference/cli/docker/network/connect/)
