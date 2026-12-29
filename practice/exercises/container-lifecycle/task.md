Put four containers into four different states. Use the image `alpine:3.25` for all of them.

| name | state |
|---|---|
| `made` | created, but never started |
| `busy` | running |
| `frozen` | paused |
| `finished` | stopped by itself, with exit code 0 |

**Done when** `docker ps -a` shows `Created`, `Up`, `Up (Paused)` and `Exited (0)`.

Docs: [docker container commands](https://docs.docker.com/reference/cli/docker/container/)
