# Settings an image carries

```dockerfile file=Dockerfile
FROM python:3.14-alpine
LABEL org.opencontainers.image.title=Configured
WORKDIR /app
COPY server.py .
ENV PORT=8000
EXPOSE 8000
CMD ["python", "server.py"]
```

```bash
docker build -t configured:1.0 .
docker run -d --name configured -P configured:1.0
sleep 1
docker port configured
curl -s "http://localhost:$(docker port configured 8000 | head -1 | sed 's/.*://')"
```

**What to take away:** `docker image inspect` shows all of this for any image, which is a quick way to find out how to use one that you didn't make.
