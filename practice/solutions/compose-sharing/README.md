# Publishing and converting an app

The bind mount goes, because nobody else has the folder:

```yaml file=compose.yaml
services:
  web:
    image: localhost:5000/shop-page:1.0
    ports:
      - "8080:80"
```

```bash
docker compose publish --insecure-registry --yes --resolve-image-digests localhost:5000/shop-app:1.0
curl -s localhost:5000/v2/_catalog
docker compose --insecure-registry localhost:5000 -f oci://localhost:5000/shop-app:1.0 config > published.yaml
cat published.yaml
```

Somebody else can now start it with `docker compose --insecure-registry localhost:5000 -f oci://localhost:5000/shop-app:1.0 up`. With a registry that uses HTTPS, the extra option goes away.

**What to take away:** Compose shows you variables and anything that looks like a secret before it publishes. Read that list. Once something is in a shared registry, others may already have it.
