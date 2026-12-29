In a swarm you don't start containers yourself. You describe a service, and the swarm keeps it that way.

1. Turn your own Docker engine into a swarm with one machine: `docker swarm init`. If it can't choose an address, add `--advertise-addr 127.0.0.1`.
2. Create a service called `web` from `nginx:alpine` with 2 copies.
3. Scale it to 3 copies.
4. Be mean: remove one of its containers with `docker rm -f`. Watch `docker service ps web` and see what the swarm does.

**Done when** 3 copies run, and the list shows one that had to be replaced.

Docs: [How services work](https://docs.docker.com/engine/swarm/how-swarm-mode-works/services/), [Deploy services](https://docs.docker.com/engine/swarm/services/)
