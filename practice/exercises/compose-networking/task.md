This app works, but all three services share one network, so the proxy that faces the world can reach the database. Change `compose.yaml`:

- two networks called `front` and `back`, and `back` has no way to the internet
- `proxy` is only on `front`, `db` is only on `back`, and `api` is on both

Then bring the running app up to date.

**Done when** the page still works at `http://localhost:8080`, and `proxy` can't reach `db`.

Docs: [Networking in Compose](https://docs.docker.com/compose/how-tos/networking/), [Networks in the Compose file](https://docs.docker.com/reference/compose-file/networks/)
