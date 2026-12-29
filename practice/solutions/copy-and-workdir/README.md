# WORKDIR, COPY and ADD

```dockerfile file=Dockerfile
FROM python:3.14-alpine
WORKDIR /srv/app
ADD theme.tar.gz ./theme/
COPY --chown=nobody public ./public
COPY src/server.py .
CMD ["python", "server.py"]
```

```bash
docker build -t placed:1.0 .
docker run --rm placed:1.0 find /srv/app -type f
```

**What to take away:** use `COPY` for ordinary files, since it does just that. Use `ADD` when you want its extras: it unpacks local tar files and can fetch from a web address or a Git repository.
