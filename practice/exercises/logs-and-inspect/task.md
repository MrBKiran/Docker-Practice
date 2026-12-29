Someone started a container called `orders`, and it stopped straight away. Find out why and get it running.

1. Look at the state of `orders` and write its exit code into `answer.txt`.
2. Read its logs to find what it's missing.
3. Remove `orders` and start it again from the same image, `orders:1.0`, in the background, with what it needs.

**Done when** a container called `orders` runs and its log says it is ready.

Docs: [View container logs](https://docs.docker.com/engine/logging/), [docker inspect](https://docs.docker.com/reference/cli/docker/inspect/)
