docker compose up -d db
for _ in $(seq 60); do docker compose exec -T db pg_isready -h 127.0.0.1 -U postgres && break; sleep 1; done
docker compose exec -T db psql -h 127.0.0.1 -U postgres -c "INSERT INTO orders (item) VALUES ('9 lamps, ordered on Sunday night')"
docker compose up -d --build || true
