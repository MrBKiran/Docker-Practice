# Ordering a Dockerfile for speed

```dockerfile file=Dockerfile
FROM python:3.14-alpine
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["flask", "run", "--host=0.0.0.0", "--port=8000"]
```

```bash
docker build -t fast-app:1.0 .
echo "# a change" >> app.py
docker build -t fast-app:1.0 .
docker run -d --name fast-app -p 8080:8000 fast-app:1.0
sleep 2
curl -s localhost:8080
```

**What to take away:** go from what changes rarely to what changes often: base image, system packages, dependency list, install, code. The same pattern works for `package.json`, `go.mod` and others.
