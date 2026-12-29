# compose-app

A complete app: nginx in front, a Node API behind it, and Redis. Start it with `docker compose up -d --build` and open `http://localhost:8080`.

Things to try:

- `docker compose up -d --scale api=3`, then reload the page a few times. Who answers?
- Stop `cache` while it runs. What does the page say, and does it recover?
- Put `cache` on a network that `web` can't reach.
- Add a second service of your own, for example a page with the number of visits.
