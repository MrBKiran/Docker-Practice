# Init containers, hooks and jobs

```yaml file=compose.yaml
services:
  web:
    image: nginx:alpine
    ports:
      - "8080:80"
    volumes:
      - pages:/usr/share/nginx/html
    pre_start:
      - image: alpine:3.25
        command: ["sh", "-c", "echo 'Prepared before the start' > /usr/share/nginx/html/index.html"]
    post_start:
      - command: touch /tmp/started

  count-pages:
    image: alpine:3.25
    profiles: [jobs]
    command: sh -c 'ls /pages | wc -l'
    volumes:
      - pages:/pages

volumes:
  pages:
```

```bash
docker compose up -d
sleep 2
curl -s localhost:8080
docker compose run --rm count-pages > answer.txt
cat answer.txt
```

**What to take away:** a `pre_start` step runs in its own container and must succeed before the service starts, so it suits database migrations. A `post_start` hook runs inside the service's own container. Compose also has a newer `jobs:` element with schedules. It's experimental, and you have to switch it on in the Docker daemon first.
