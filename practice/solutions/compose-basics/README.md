# One file for the whole app

```yaml file=compose.yaml
services:
  web:
    build: .
    ports:
      - "8080:8000"
    depends_on:
      - cache

  cache:
    image: redis:8-alpine
```

```bash
docker compose up -d
sleep 2
curl -s localhost:8080
curl -s localhost:8080
docker compose ps
```

**What to take away:** Compose made a network for the app and gave each container its service's name, which is why `cache` works as an address. `docker compose down` removes the containers and the network again.
