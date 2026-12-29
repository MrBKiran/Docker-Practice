Containers on the same bridge network can talk to each other. You can make your own and decide its addresses.

1. Create a bridge network called `lab-net` with the subnet `10.77.0.0/24`.
2. Start `traefik/whoami` in the background as `fixed` on that network, always with the address `10.77.0.50`.
3. Start `alpine:3.25` as `visitor` on the same network, running `sleep 3600`. Docker chooses its address.
4. From `visitor`, fetch `http://10.77.0.50` and save the answer as `page.txt`.

**Done when** both containers are on the network and `page.txt` holds the answer.

Docs: [Bridge network driver](https://docs.docker.com/engine/network/drivers/bridge/), [docker network create](https://docs.docker.com/reference/cli/docker/network/create/)
