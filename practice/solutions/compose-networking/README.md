# Networking in Compose

```yaml file=compose.yaml
services:
  proxy:
    image: nginx:alpine
    ports:
      - "8080:80"
    volumes:
      - ./proxy.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      - api
    networks:
      - front

  api:
    image: traefik/whoami
    networks:
      - front
      - back

  db:
    image: redis:8-alpine
    networks:
      - back

networks:
  front:
  back:
    internal: true
```

```bash
docker compose up -d
sleep 1
curl -s localhost:8080 | head -2
docker compose exec -T proxy nc -z -w 2 db 6379 || echo "good, no way to the database"
```

**What to take away:** a service that lists no networks lands on one called `default`. As soon as it lists some, it's only on those.
