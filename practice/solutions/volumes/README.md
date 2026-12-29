# Volumes

```bash
docker run -d --name notes-db -e POSTGRES_PASSWORD=practice \
  --mount type=volume,source=notes-data,target=/var/lib/postgresql \
  postgres:18-alpine
until docker exec notes-db pg_isready -h 127.0.0.1 -U postgres; do sleep 1; done
docker exec notes-db psql -U postgres -c "CREATE TABLE notes (text TEXT)"
docker exec notes-db psql -U postgres -c "INSERT INTO notes VALUES ('still here')"
```

```bash
docker rm -f notes-db
docker run -d --name notes-db-2 -e POSTGRES_PASSWORD=practice \
  --mount type=volume,source=notes-data,target=/var/lib/postgresql \
  postgres:18-alpine
until docker exec notes-db-2 pg_isready -h 127.0.0.1 -U postgres; do sleep 1; done
docker exec notes-db-2 psql -U postgres -c "SELECT * FROM notes"
```

**What to take away:** the container is replaceable, the volume is not. Many older guides mount Postgres at `/var/lib/postgresql/data`. From version 18 the official image expects `/var/lib/postgresql`.
