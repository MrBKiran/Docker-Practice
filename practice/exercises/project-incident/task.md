It's Monday morning, and the shop is down. A colleague "tidied up" on Friday and is on a plane now. The app has four services: `web` (nginx), `api` and `worker` (Python), and `db` (Postgres).

There are six separate mistakes, in `compose.yaml` and in `api/Dockerfile`. The Python code, `proxy.conf` and `db/init.sql` are fine. Find and fix the mistakes until the shop works again.

- **Don't lose the data.** The volume of `db` holds orders that exist nowhere else. So no `docker compose down -v`.
- The worker keeps a memory limit of 128 MB at most, because the server is small.
- `web` must not be able to reach `db`.

Start with `docker compose up -d --build`, look at what fails, and go on from there. Write one line for each cause into `incident.md` as you go. Your colleague will want to read it.

**Done when** `http://localhost:8080/orders` lists all orders, `worker` keeps running, and everything is healthy.

Docs: [docker compose logs](https://docs.docker.com/reference/cli/docker/compose/logs/), [docker compose ps](https://docs.docker.com/reference/cli/docker/compose/ps/)
