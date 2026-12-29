In a swarm, a published port is open on every machine, even on those where the service doesn't run. That's the routing mesh. `node1` (manager), `node2` and `node3` form a swarm.

1. Create a service called `front` from `traefik/whoami` with only 1 copy, and publish port 80 of the container as port 8080.
2. Ask all three machines and see that each one answers: `docker exec node1 wget -qO- http://10.88.0.12:8080`, and the same for `10.88.0.11` and `10.88.0.13`.
3. Create a second service called `direct`, also with 1 copy, that goes around the mesh: publish port 80 as port 8090 in the mode `host`, and only on `node3`.

**Done when** `front` answers on every machine, and `direct` only on `node3`.

Docs: [Swarm mode routing mesh](https://docs.docker.com/engine/swarm/ingress/), [Bypass the routing mesh](https://docs.docker.com/engine/swarm/ingress/#bypass-the-routing-mesh)
