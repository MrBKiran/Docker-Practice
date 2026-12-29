# Compose Watch

```yaml file=compose.yaml
services:
  web:
    build: .
    ports:
      - "8080:80"
    develop:
      watch:
        - action: sync
          path: ./site
          target: /usr/share/nginx/html
        - action: rebuild
          path: ./nginx.conf
```

```bash
docker compose up -d --build
```

Now `docker compose watch` (or `docker compose up --watch`) keeps an eye on the files until you press Ctrl+C.

**What to take away:** a bind mount shows a whole folder, including things you don't want in there, such as packages made for another system. Watch copies only what you name. For an app that has to restart to see a change, the action is `sync+restart`.
