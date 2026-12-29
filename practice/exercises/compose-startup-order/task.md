`report` reads from a database as soon as it starts, and gives up if the database isn't there. The database needs a few seconds for its first start, so `docker compose up` fails.

1. Start it with `docker compose up -d` and look at `docker compose ps -a` and `docker compose logs report`.
2. Give `db` a health check that tells when it really answers.
3. Let `report` wait until `db` is healthy. Don't change its command and don't add a restart policy.
4. Test from scratch: `docker compose down -v`, then `docker compose up -d`.

**Done when** `report` works on the first try, starting from nothing.

Docs: [Control startup and shutdown order](https://docs.docker.com/compose/how-tos/startup-order/)
