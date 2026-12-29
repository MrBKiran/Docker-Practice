A process can be running and still be useless, because it hangs. Docker only notices when the image tells it how to check. This app answers `/health` with "ok" while it's well. If you open `/freeze`, it hangs.

1. Add a health check to the `Dockerfile` that asks `http://127.0.0.1:8000/health`, every 2 seconds, waits no longer than 2 seconds for the answer, and gives up after 2 failures in a row.
2. Build it as `guarded:1.0` and run it in the background as `guarded` on port 8080. `docker ps` shows `(healthy)` after a moment.
3. If you like, open `/freeze` and watch it turn `(unhealthy)`. Start a fresh one afterwards.

**Done when** `guarded` is healthy, and a frozen one is noticed.

Docs: [HEALTHCHECK](https://docs.docker.com/reference/dockerfile/#healthcheck)
