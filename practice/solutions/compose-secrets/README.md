# Secrets and configs

```bash
printf 'lamp-post-42' > db_password.txt
```

```yaml file=compose.yaml
services:
  db:
    image: postgres:18-alpine
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets:
      - db_password
    volumes:
      - db-data:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U postgres"]
      interval: 1s
      retries: 30

  report:
    image: postgres:18-alpine
    depends_on:
      db:
        condition: service_healthy
    secrets:
      - db_password
    command: >
      sh -c 'PGPASSWORD=$$(cat /run/secrets/db_password)
      psql -h db -U postgres -tAc "SELECT current_user" && echo "logged in" && exec sleep 86400'

volumes:
  db-data:

secrets:
  db_password:
    file: ./db_password.txt
```

```bash
docker compose down -v
docker compose up -d
sleep 1
docker compose logs report
```

**What to take away:** only the services that list a secret can see it, and it stays out of `docker inspect` and the logs. Many official images take a variable ending in `_FILE` for this. Keep the file itself out of Git.
