# Profiles

```bash
sed -i '/^  inspector:/a\    profiles: [tools]' compose.yaml
sed -i '/^  load-test:/a\    profiles: [test]' compose.yaml
cat compose.yaml
docker compose --profile tools up -d
docker compose --profile tools ps
```

By hand you'd just add one line to each service:

```yaml
  inspector:
    profiles: [tools]
```

**What to take away:** `docker compose run --rm load-test` starts a service by name even when its profile is off, which is handy for one-time jobs. Give `down` the same profile, or it leaves those containers running.
