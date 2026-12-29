Some containers are only for certain moments, like a tool for looking into the database or a load test. With profiles, one file holds them all and a plain `up` starts only what you always need.

Change `compose.yaml` so that:

- `web` and `cache` always start
- `inspector` only starts with the profile `tools`
- `load-test` only starts with the profile `test`

Then start the app with the profile `tools`.

**Done when** `web`, `cache` and `inspector` are running and `load-test` was never started.

Docs: [Using profiles with Compose](https://docs.docker.com/compose/how-tos/profiles/)
