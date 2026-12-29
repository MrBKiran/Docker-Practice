# Bind mounts

```bash
docker run -d --name live-site -p 8080:80 \
  --mount type=bind,source="$(pwd)/site",target=/usr/share/nginx/html,readonly \
  nginx:alpine
sleep 1
curl -s localhost:8080
echo "<h1>Edited while running</h1>" > site/index.html
curl -s localhost:8080
```

**What to take away:** use bind mounts for code and settings while you develop, and volumes for data that belongs to the app. `--mount` stops with an error when the source folder doesn't exist. `-v` quietly makes an empty one, which hides typing mistakes.
