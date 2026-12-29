A registry stores images so that other machines can pull them. Run one of your own and use it, without needing an account anywhere.

1. Start the image `registry:3` in the background as `my-registry`, with port 5000 published on 5000.
2. Tag `nginx:alpine` as `localhost:5000/team/web:1.0` and push it.
3. Remove `localhost:5000/team/web:1.0` from your machine, then pull it back from the registry.
4. Ask the registry what it holds: `curl localhost:5000/v2/_catalog`

**Done when** the registry lists `team/web` with the tag `1.0`, and the image is back on your machine.

Docs: [What is a registry?](https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-registry/), [docker image push](https://docs.docker.com/reference/cli/docker/image/push/)
