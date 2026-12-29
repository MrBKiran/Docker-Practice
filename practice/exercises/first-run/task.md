Run your first two containers and give each a name, so you can find it afterwards.

1. Run the image `hello-world` in a container called `hello`. Read what it prints: it lists the steps that `docker run` just took.
2. Run the image `alpine:3.25` in a container called `greeter`, with a command that prints a line with the word `Docker` in it.
3. Both containers have finished. Find them with `docker ps`, and then with `docker ps -a`.

**Done when** both containers exist and ended without an error.

Docs: [Run your first container](https://docs.docker.com/learn/content/run-your-first-container/), [docker container run](https://docs.docker.com/reference/cli/docker/container/run/)
