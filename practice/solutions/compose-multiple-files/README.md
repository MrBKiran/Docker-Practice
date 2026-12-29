# Merge, extend and include

```yaml file=compose.override.yaml
services:
  web:
    ports:
      - "8080:80"
    volumes:
      - ./site:/usr/share/nginx/html:ro
```

```yaml file=compose.prod.yaml
services:
  web:
    ports:
      - "80:80"
    restart: unless-stopped
    mem_limit: 128m
```

```bash
docker compose up -d
docker compose -f compose.yaml -f compose.prod.yaml config
```

**What to take away:** later files win for single values, while lists such as `ports` are added together. That is why the port isn't in the shared file: both ports would be open in production. As soon as you use `-f`, Compose no longer reads the override file by itself.
