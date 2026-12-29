# node-api

An Express app on port 3000. It starts with `node server.js`. Opening `/crash` ends it.

Things to try:

- Write a `Dockerfile` for `node:24-alpine`. There is no `package-lock.json`, so make one: `docker run --rm -v "$(pwd):/app" -w /app node:24-alpine npm install --package-lock-only`
- Find a restart policy that survives `/crash`.
- Use Compose Watch to see changes without a rebuild.
