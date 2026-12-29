# Your first Dockerfile

```dockerfile file=Dockerfile
FROM python:3.14-alpine
WORKDIR /app
COPY server.py .
CMD ["python", "server.py"]
```

```bash
docker build -t hello-page:1.0 .
docker run -d --name hello-page -p 8080:8000 hello-page:1.0
sleep 1
curl -s localhost:8080
```

**What to take away:** `FROM`, `WORKDIR` and `COPY` happen when you build. `CMD` only writes down what to run, and it happens each time a container starts.
