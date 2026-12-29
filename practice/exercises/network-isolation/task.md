Three containers of a small shop all sit on one network, `shop-flat`. So the website can reach the database directly, and so could anybody who breaks into the website.

Rearrange the networks while the containers keep running:

| container | may talk to |
|---|---|
| `shop-web` | `shop-api` |
| `shop-api` | `shop-web` and `shop-db` |
| `shop-db` | `shop-api` only, and not the internet |

1. Create `shop-front-net`, and create `shop-back-net` without a way to the outside.
2. Connect each container to the networks it needs.
3. Take all three off `shop-flat`.

**Done when** the table is true.

Docs: [Networking overview](https://docs.docker.com/engine/network/), [docker network create, internal](https://docs.docker.com/reference/cli/docker/network/create/#network-internal-mode---internal)
