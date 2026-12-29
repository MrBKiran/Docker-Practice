# Running as a non-root user

```dockerfile file=Dockerfile
FROM python:3.14-alpine
RUN adduser -D -H -u 10001 app && mkdir /data && chown app /data
WORKDIR /app
COPY server.py .
USER app
EXPOSE 8000
CMD ["python", "server.py"]
```

```bash
docker build -t careful:1.0 .
docker run -d --name careful -p 8080:8000 --mount type=volume,source=careful-data,target=/data careful:1.0
sleep 1
curl -s localhost:8080
docker exec careful id
```

**What to take away:** choose the number yourself, because the machine and its volumes only know numbers and not names. Many official images already bring a user along, for example `node`.
