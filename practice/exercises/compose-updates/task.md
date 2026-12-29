The app is running: `web` in version 1.0, one `worker`, and a `cache` that must not restart, because it holds data in memory.

1. Move `web` to version 2.0. The image `shop-page:2.0` is on your machine already.
2. Run three copies of `worker`, and write that into `compose.yaml`, so that it stays that way.
3. Do both without restarting `cache`.

**Done when** the page says `version 2.0`, three workers run, and `cache` never stopped.

Docs: [Use Compose in production](https://docs.docker.com/compose/how-tos/production/), [docker compose up](https://docs.docker.com/reference/cli/docker/compose/up/)
