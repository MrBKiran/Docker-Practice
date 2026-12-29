# Backing up and sharing volumes

```bash
docker run --rm \
  --mount type=volume,source=shop-data,target=/data,readonly \
  --mount type=bind,source="$(pwd)",target=/backup \
  alpine:3.25 tar -czf /backup/backup.tar.gz -C /data .
tar -tzf backup.tar.gz
```

```bash
docker run --rm \
  --mount type=volume,source=shop-data-copy,target=/data \
  --mount type=bind,source="$(pwd)",target=/backup,readonly \
  alpine:3.25 tar -xzf /backup/backup.tar.gz -C /data
docker run --rm -v shop-data-copy:/data alpine:3.25 find /data -type f
```

**What to take away:** for a running database, use its own tool instead, such as `pg_dump`. Files copied while a database writes to them may not fit together.
