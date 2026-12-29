The website is copied into the image, so every change needs a new build. Compose Watch can bring changes into the running container for you.

Change `compose.yaml` so that:

- a change in the folder `site/` is copied into the container at `/usr/share/nginx/html`
- a change in `nginx.conf` builds the image again and replaces the container

Start it with `docker compose up --watch`, change `site/index.html` in the editor, and reload `http://localhost:8080`. Press Ctrl+C when you're done, then start it in the background with `docker compose up -d`.

**Done when** both rules are there and a changed file reaches the running container.

Docs: [Use Compose Watch](https://docs.docker.com/compose/how-tos/file-watch/)
