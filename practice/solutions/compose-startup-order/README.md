# Startup order

```yaml file=compose.yaml
services:
  db:
    image: postgres:18-alpine
    environment:
      POSTGRES_PASSWORD: practice
    volumes:
      - ./init:/docker-entrypoint-initdb.d:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U postgres"]
      interval: 1s
      timeout: 3s
      retries: 30

  report:
    image: postgres:18-alpine
    depends_on:
      db:
        condition: service_healthy
    environment:
      PGPASSWORD: practice
    command: >
      sh -c 'psql -h db -U postgres -tAc "SELECT count(*) FROM lamps" && echo "report is ready" && exec sleep 86400'
```

```bash
docker compose down -v
docker compose up -d
sleep 1
docker compose logs report
```

**What to take away:** a health check should ask the same way the others will ask. A check that is easier to pass than the real thing says "ready" too early. In production, an app should also cope with a database that goes away later, because `depends_on` only helps at the start.
