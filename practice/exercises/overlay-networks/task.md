An overlay network connects containers on different machines as if they were on one. `node1` (manager), `node2` and `node3` form a swarm.

1. On `node1`, create an overlay network called `wide` that ordinary containers may join too, not only services.
2. On `node2`, start a container called `left` from `traefik/whoami` on that network.
3. On `node3`, start a container called `right` from `alpine:3.25` on that network, running `sleep 3600`.
4. From `right`, fetch `http://left` by its name, and save the answer here as `page.txt`.

**Done when** a container on one machine reaches one on another machine by name, without a published port.

Docs: [Overlay network driver](https://docs.docker.com/engine/network/drivers/overlay/)
