# PID 1 and stopping cleanly

The shell form, `CMD echo "starting" && python -u app.py`, makes `sh` process 1. The exec form starts Python directly:

```dockerfile file=Dockerfile
FROM python:3.14-alpine
WORKDIR /app
COPY app.py .
CMD ["python", "-u", "app.py"]
```

```bash
docker build -t saver:1.0 .
docker run -d --name saver saver:1.0
sleep 2
time docker stop saver
docker logs saver | tail -2
docker inspect -f '{{.State.ExitCode}}' saver
```

**What to take away:** use the exec form for `CMD` and `ENTRYPOINT`. If you do need a shell script to start things up, let it end with `exec your-program`, so that the program takes over as process 1.
