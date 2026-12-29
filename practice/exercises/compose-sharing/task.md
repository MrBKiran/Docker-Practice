A Compose app can be published to a registry, just like an image. Then others can start it without having your files. A registry runs at `localhost:5000`, with the image `localhost:5000/shop-page:1.0` in it.

This registry has no encryption, so Compose needs one extra option each time: `docker compose publish --insecure-registry ...` when you publish, and `docker compose --insecure-registry localhost:5000 ...` when you read. A real registry, such as Docker Hub, needs neither.

1. Publish this app as `localhost:5000/shop-app:1.0`.
2. Look at what the registry holds: `curl localhost:5000/v2/_catalog`
3. Print the published app back from the registry, with the image's digest filled in, and save it as `published.yaml`.

Before you publish, look at `compose.yaml`: one line only works on your machine, because nobody else has that folder. Take it out.

**Done when** the registry holds `shop-app:1.0`, and `published.yaml` names the image.

Docs: [Compose OCI artifacts](https://docs.docker.com/compose/how-tos/oci-artifact/), [docker compose publish](https://docs.docker.com/reference/cli/docker/compose/publish/)
