# Stacks and node maintenance

```yaml file=stack.yaml
services:
  api:
    image: traefik/whoami:latest
    deploy:
      replicas: 4
      placement:
        constraints:
          - node.role == worker
      resources:
        limits:
          memory: 32M
```

```bash
docker exec -i node1 docker stack deploy -c - demo < stack.yaml
sleep 5
docker exec node1 docker stack ps demo --filter desired-state=running
```

```bash
docker exec node1 docker node update --availability drain node2
sleep 8
docker exec node1 docker stack ps demo --filter desired-state=running
```

**What to take away:** when `node2` is active again, the swarm doesn't move anything back by itself, because that would interrupt working containers. `docker service update --force demo_api` spreads them out again.
