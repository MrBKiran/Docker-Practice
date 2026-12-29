Three special ways to connect a container.

1. **No network:** start `alpine:3.25` as `offline`, running `sleep 3600`, with no network at all. Look at what `docker exec offline ip addr` shows.
2. **Somebody else's network:** start `nginx:alpine` as `quiet-web`, without publishing anything. Then start `alpine:3.25` as `helper`, running `sleep 3600`, inside the network of `quiet-web`. From `helper`, fetch `http://localhost` and save it here as `page.html`.
3. **The machine's network:** start `traefik/whoami` as `on-host` directly on the network of the machine, and let it listen on port 8090 by adding `--port 8090` after the image name.

**Done when** all three are running and `page.html` holds nginx's page.

Docs: [None network driver](https://docs.docker.com/engine/network/drivers/none/), [Host network driver](https://docs.docker.com/engine/network/drivers/host/), [Container networks](https://docs.docker.com/engine/network/#container-networks)
