A swarm is a group of Docker engines that work as one. Three small machines are waiting: `node1`, `node2` and `node3`. Each is a Docker engine of its own, running in a container. You give one a command with `docker exec`, for example `docker exec node1 docker info`.

1. Start a swarm on `node1`. Its address is `10.88.0.11`.
2. Let `node2` and `node3` join as workers.
3. Promote `node2` to a manager.
4. Give `node3` the label `disk=ssd`, so that you could later send certain work there.

**Done when** `docker exec node1 docker node ls` shows three machines, two of them managers.

Docs: [Swarm key concepts](https://docs.docker.com/engine/swarm/key-concepts/), [Create a swarm](https://docs.docker.com/engine/swarm/swarm-tutorial/create-swarm/), [Manage nodes](https://docs.docker.com/engine/swarm/manage-nodes/)
