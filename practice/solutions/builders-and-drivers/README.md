# Builders and drivers

```bash
docker buildx ls
docker buildx create --name lab-builder --driver docker-container --bootstrap
docker buildx build --builder lab-builder --load -t built-elsewhere:1.0 .
docker buildx du --builder lab-builder
docker run --rm built-elsewhere:1.0
```

**What to take away:** the `docker` driver is simple and puts images straight into your image store. The `docker-container` driver supports every BuildKit feature, whatever the daemon's image store is, and you can throw it away with its cache: `docker buildx rm lab-builder`.
