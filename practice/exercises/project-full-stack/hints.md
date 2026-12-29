## 1
Go one service at a time: `db` alone with its volume, secret and health check. Then `api`, tested with `docker compose exec api wget -qO- http://127.0.0.1:8000/health`. Then `web`.
## 2
Compose gives a secret to a service as the file `/run/secrets/<name>`. That path goes into `POSTGRES_PASSWORD_FILE` for `db` and into `DB_PASSWORD_FILE` for `api`.
## 3
`docker compose up -d --build --wait` builds, starts and waits until everything is healthy. If it doesn't get there, `docker compose ps -a` and `docker compose logs <service>` tell you where it stopped.
