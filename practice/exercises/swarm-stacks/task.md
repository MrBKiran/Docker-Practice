A stack is a whole app in a swarm, described in one Compose file. `node1` (manager), `node2` and `node3` form a swarm.

1. Complete `stack.yaml`: the service `api` runs 4 copies, only on workers, and each copy may use 32 MB of memory.
2. Deploy it from `node1` as the stack `demo`. The file is on your side, so hand it over through the input: `docker exec -i node1 docker stack deploy -c - demo < stack.yaml`
3. `node2` needs maintenance. Empty it, so that the swarm moves its containers to another machine and gives it no new ones.

**Done when** all 4 copies run, and none of them on `node2`.

Docs: [Deploy a stack to a swarm](https://docs.docker.com/engine/swarm/stack-deploy/), [Drain a node](https://docs.docker.com/engine/swarm/swarm-tutorial/drain-node/), [Compose deploy section](https://docs.docker.com/reference/compose-file/deploy/)
