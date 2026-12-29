# Health checks

```dockerfile file=Dockerfile
FROM python:3.14-alpine
WORKDIR /app
COPY server.py .
EXPOSE 8000
HEALTHCHECK --interval=2s --timeout=2s --retries=2 \
  CMD wget -qO /dev/null http://127.0.0.1:8000/health || exit 1
CMD ["python", "server.py"]
```

```bash
docker build -t guarded:1.0 .
docker run -d --name guarded -p 8080:8000 guarded:1.0
sleep 4
docker ps --filter name=guarded
```

**What to take away:** Docker only marks a container as unhealthy, and a restart policy doesn't react to that. Compose uses the mark for the startup order, and Swarm replaces an unhealthy container. Two seconds is quick for trying things out. In production, every 30 seconds is more usual.
