## 1
A folder on your machine can't be published, so the bind mount has to go. The app doesn't need it, because the page is in the image.
## 2
`docker compose publish <registry>/<name>:<tag>` publishes. Add `--resolve-image-digests` to pin the image.
## 3
`docker compose -f oci://localhost:5000/shop-app:1.0 config` reads the app from the registry.
