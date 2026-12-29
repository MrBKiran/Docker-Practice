Put the storage, network and Compose lessons together. This folder has the code of a small notes app and nothing that has to do with Docker. Build the whole thing.

- `web/`: a page (`index.html`) and an nginx config (`nginx.conf`) that sends `/api` on to the address `api:8000`. The config belongs at `/etc/nginx/conf.d/default.conf`.
- `api/`: a Python app. Install `requirements.txt` and start it with `python app.py`. It listens on port 8000, answers `/health`, and reads `DB_HOST` and `DB_PASSWORD_FILE` (the path of a file with the password).
- a Postgres database (`postgres:18-alpine`) that the app reaches as user `postgres`.

What you make: a `Dockerfile` in `web/` and in `api/`, a `compose.yaml` with the services `web`, `api` and `db`, and `db_password.txt`.

It has to:

- answer on `http://localhost:8080`, and publish nothing else
- keep the notes when all containers are replaced
- keep the password out of `compose.yaml` and out of every container's settings
- keep `web` away from `db`
- have health checks on `api` and `db`, and start in the right order: `db`, `api`, `web`
- run `api` as a user that isn't root
- restart everything unless you stop it, and give every service a memory limit

**Done when** `lab check` agrees. It stops and starts your app once, to see whether the notes survive.

Docs: [Compose file reference](https://docs.docker.com/reference/compose-file/), [Compose in production](https://docs.docker.com/compose/how-tos/production/)
