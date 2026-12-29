A bind mount shows a folder of your machine inside the container. You edit on your side, and the container sees it at once.

1. Start `nginx:alpine` in the background as `live-site`, on port 8080. Mount the folder `site` from here at `/usr/share/nginx/html`, so that the container can read it but not write to it.
2. Open `http://localhost:8080`.
3. Change `site/index.html` so that the page says `Edited while running`. Reload the page. Don't restart or rebuild anything.

**Done when** the page shows your change, and the container can't write to the folder.

Docs: [Bind mounts](https://docs.docker.com/engine/storage/bind-mounts/)
