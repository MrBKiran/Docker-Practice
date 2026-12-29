The database password is in `compose.yaml`, and anyone who can run `docker inspect` can read it from the variables of both containers. Use a Compose secret instead.

1. Put the password `lamp-post-42` into a file called `db_password.txt`, and declare it as the secret `db_password`.
2. Give the secret to both services. Compose shows it to them as the file `/run/secrets/db_password`.
3. The Postgres image reads the password from a file when you set `POSTGRES_PASSWORD_FILE`.
4. `report` uses `psql`, which reads `PGPASSWORD`. Set that inside its command, from the file, just before `psql` runs.
5. Remove both passwords from the variables, then start from scratch: `docker compose down -v` and `docker compose up -d`.

**Done when** `report` can log in, and the password isn't in `compose.yaml` or in any container's settings.

Docs: [Manage secrets securely in Docker Compose](https://docs.docker.com/compose/how-tos/use-secrets/)
