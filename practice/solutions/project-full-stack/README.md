# Project: a complete app with Compose

```bash
printf 'pick-your-own-%s' "$RANDOM" > db_password.txt
```

```dockerfile file=api/Dockerfile
FROM python:3.14-alpine
RUN adduser -D -H -u 10001 app
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py .
USER app
EXPOSE 8000
CMD ["python", "app.py"]
```

```dockerfile file=web/Dockerfile
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/
```

```yaml file=compose.yaml
services:
  web:
    build: web
    ports:
      - "8080:80"
    depends_on:
      api:
        condition: service_healthy
    networks: [front]
    restart: unless-stopped
    mem_limit: 64m

  api:
    build: api
    environment:
      DB_HOST: db
      DB_PASSWORD_FILE: /run/secrets/db_password
    secrets: [db_password]
    depends_on:
      db:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "wget", "-qO", "/dev/null", "http://127.0.0.1:8000/health"]
      interval: 2s
      timeout: 5s
      retries: 15
    networks: [front, back]
    restart: unless-stopped
    mem_limit: 256m

  db:
    image: postgres:18-alpine
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets: [db_password]
    volumes:
      - notes:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U postgres"]
      interval: 2s
      timeout: 3s
      retries: 30
    networks: [back]
    restart: unless-stopped
    mem_limit: 512m

networks:
  front:
  back:
    internal: true

volumes:
  notes:

secrets:
  db_password:
    file: ./db_password.txt
```

```bash
docker compose up -d --build --wait
curl -s -X POST -d "My first note" http://localhost:8080/api/notes
curl -s http://localhost:8080/api/notes
docker compose ps
```

Worth a second look:

- `/health` asks the database too. So `api` only counts as healthy when it can really do its work.
- `python app.py` starts Flask's own small server, which is fine for practising. For real traffic, use a server made for it, such as Gunicorn.
- The memory limits are guesses. Look at `docker stats` under real use and adjust them.
