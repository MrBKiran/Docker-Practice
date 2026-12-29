The last project: take an app from its code to a running stack, and be able to do it again for every new version. Your engine is in swarm mode, and a registry runs at `localhost:5000`.

`app/` holds a small server with tests. It listens on port 8000, answers `/health`, shows its version from the variable `APP_VERSION`, and signs each answer with the key in `/run/secrets/ship_key`.

Make three things:

**`app/Dockerfile`** with a stage called `test` that runs `python -m unittest`. The final image doesn't contain the tests, isn't root, takes the version as the build argument `APP_VERSION`, and has a health check.

**`stack.yaml`** with one service called `api`:
- the image is `localhost:5000/ship:${VERSION}`
- 3 copies, with a memory limit
- the secret `ship_key`, from the file `ship_key.txt` with any text you like
- an update starts the new copy before it stops the old one, and goes back by itself when it fails

**`deploy.sh`**, called with a version: `bash deploy.sh 1.0`. It tests, builds, pushes, and deploys the stack `ship`. It ends with an error when the tests fail or when the new version doesn't come up.

Deploy version `1.0`, then `1.1`.

**Done when** `lab check` agrees. It also deploys a broken version, to see whether your stack survives it.

Docs: [Deploy a stack](https://docs.docker.com/engine/swarm/stack-deploy/), [Compose deploy section](https://docs.docker.com/reference/compose-file/deploy/), [docker stack deploy](https://docs.docker.com/reference/cli/docker/stack/deploy/)
