# Cache and bind mounts

```dockerfile file=Dockerfile
FROM python:3.14-alpine
WORKDIR /app
RUN --mount=type=cache,target=/root/.cache/pip \
    --mount=type=bind,source=requirements.txt,target=/tmp/requirements.txt \
    pip install -r /tmp/requirements.txt
COPY app.py .
CMD ["python", "app.py"]
```

```bash
docker build -t cached-app:1.0 .
echo "itsdangerous" >> requirements.txt
docker build --progress=plain -t cached-app:1.0 . 2>&1 | grep -E 'Using cached|Downloading' | head -5
docker run --rm cached-app:1.0
```

**What to take away:** the layer cache saves a whole step, and a cache mount helps when the step has to run anyway. Other tools have their own folders, for example `/root/.npm` for npm and `/go/pkg/mod` for Go.
