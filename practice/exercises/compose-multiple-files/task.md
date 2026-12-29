You want the same app on your own machine and on a server, with a few differences. Keep `compose.yaml` as it is and add two files:

**`compose.override.yaml`**, for your machine. Compose reads it by itself.
- `web` is on port 8080
- the folder `./site` is mounted at `/usr/share/nginx/html`

**`compose.prod.yaml`**, for the server. You name it on the command line.
- `web` is on port 80
- `web` restarts unless you stop it
- `web` gets 128 MB of memory at most

Start the version for your own machine.

**Done when** `http://localhost:8080` shows the page from `site`, and the version for the server has nothing of your machine in it.

Docs: [Merge Compose files](https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/)
