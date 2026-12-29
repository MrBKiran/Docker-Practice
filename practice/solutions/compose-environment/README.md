# Variables and .env files

```text file=.env
WEB_PORT=8085
WEB_NAME=team-blue
```

```yaml file=compose.yaml
services:
  web:
    image: traefik/whoami
    ports:
      - "${WEB_PORT:-8080}:80"
    environment:
      WHOAMI_NAME: ${WEB_NAME:?set WEB_NAME in .env}
```

```bash
docker compose up -d
sleep 1
curl -s localhost:8085 | head -1
docker compose config
```

**What to take away:** `.env` fills in the Compose file itself. To hand a whole file of variables to a container, use `env_file:` on the service. A variable in your shell wins over `.env`. Keep `.env` out of Git, and commit an example file without real values instead.
