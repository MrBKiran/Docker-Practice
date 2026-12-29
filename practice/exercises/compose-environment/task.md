The port and the name are written into `compose.yaml`, so everybody has to edit that file. Move them out.

Compose reads a file called `.env` in this folder and fills in `${...}` in `compose.yaml`.

- The port on your machine comes from `WEB_PORT`, and is `8080` when nobody sets it.
- The value of `WHOAMI_NAME` comes from `WEB_NAME`. If it's missing, Compose stops with a clear message.
- Your `.env` sets the port to `8085` and the name to `team-blue`.

**Done when** `http://localhost:8085` shows `Name: team-blue`, and the file also works with other values.

Docs: [Interpolation](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/), [Ways to set environment variables](https://docs.docker.com/compose/how-tos/environment-variables/set-environment-variables/)
