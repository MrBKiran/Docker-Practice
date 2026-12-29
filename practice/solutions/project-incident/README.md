# Project: repair a broken app

The order in which you meet them:

1. **api stops with `ModuleNotFoundError: No module named 'database'`.** The `Dockerfile` doesn't copy `database.py`.
2. **api can't find the host `database`.** The service is called `db`.
3. **api still can't find `db`.** It isn't on the network `back`.
4. **api runs but isn't healthy.** The health check asks port 8080, and the app listens on 8000.
5. **web runs, but the page doesn't answer.** nginx listens on 80 in the container, and the mapping leads to 8080.
6. **worker stops with code 137.** It was killed at 16 MB and needs more.

```bash
sed -i 's/^COPY app.py worker.py/COPY app.py worker.py database.py/' api/Dockerfile
sed -i 's/DB_HOST: database/DB_HOST: db/' compose.yaml
sed -i '/^  api:/,/^  worker:/ s/networks: \[front\]/networks: [front, back]/' compose.yaml
sed -i 's|127.0.0.1:8080/health|127.0.0.1:8000/health|' compose.yaml
sed -i 's/"8080:8080"/"8080:80"/' compose.yaml
sed -i 's/limit: 16m/limit: 96m/' compose.yaml
```

```bash
cat > incident.md <<'EOF'
- api: database.py was missing from the image
- api: looked for the host "database", but the service is called db
- api: was not on the network back
- api: the health check asked port 8080 instead of 8000
- web: the port mapping led to 8080 instead of 80
- worker: the memory limit of 16 MB was too low
EOF
docker compose up -d --build --wait
curl -s http://localhost:8080/orders
```

**What to take away:** one fix often uncovers the next problem, so change one thing, look again, and write it down. Reading the log first is quicker than guessing. And the data survived because nobody touched the volume.
