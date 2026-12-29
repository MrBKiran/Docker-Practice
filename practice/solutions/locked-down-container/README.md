# Locking a container down

```bash
docker run -d --name fortress \
  -p 127.0.0.1:8080:8000 \
  --user 10001:10001 \
  --read-only --tmpfs /tmp \
  --cap-drop ALL \
  --security-opt no-new-privileges \
  --memory 128m --pids-limit 50 \
  fortress:1.0
sleep 1
curl -s localhost:8080
docker exec fortress sh -c 'touch /app/x' || echo "can't write there"
```

**What to take away:** none of this needed a change to the app or the image. In Compose, the same settings are called `user`, `read_only`, `tmpfs`, `cap_drop`, `security_opt`, `mem_limit` and `pids_limit`.
