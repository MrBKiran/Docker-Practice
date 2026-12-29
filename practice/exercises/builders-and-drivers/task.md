`docker build` normally uses the builder inside the Docker daemon. You can add other builders, each with its own cache and its own abilities. One that runs in a container is the usual next step.

1. Look at what you have: `docker buildx ls`
2. Create a builder called `lab-builder` with the driver `docker-container`, and start it.
3. Build this folder with it, as `built-elsewhere:1.0`, and make sure the image ends up on your machine.
4. See how much cache the new builder has: `docker buildx du --builder lab-builder`

**Done when** the image exists and came from `lab-builder`. Your normal builder should stay the default.

Docs: [Builders](https://docs.docker.com/build/builders/), [Docker container driver](https://docs.docker.com/build/builders/drivers/docker-container/)
