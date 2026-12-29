## 1
A folder on your machine can't be part of the published app, so the bind mount has to go. The app doesn't need it, because the page is in the image.
## 2
`docker compose publish --insecure-registry <registry>/<name>:<tag>` publishes. Add `--resolve-image-digests` to pin the image.
## 3
`docker compose --insecure-registry localhost:5000 -f oci://localhost:5000/shop-app:1.0 config` reads the app from the registry.
