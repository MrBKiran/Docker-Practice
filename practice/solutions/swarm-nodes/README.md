# Managers and workers

```bash
docker exec node1 docker swarm init --advertise-addr 10.88.0.11
token=$(docker exec node1 docker swarm join-token -q worker)
docker exec node2 docker swarm join --token "$token" 10.88.0.11:2377
docker exec node3 docker swarm join --token "$token" 10.88.0.11:2377
```

```bash
docker exec node1 docker node promote node2
docker exec node1 docker node update --label-add disk=ssd node3
docker exec node1 docker node ls
```

**What to take away:** managers decide and workers work, though a manager also runs containers unless you tell it not to. The join token is a secret: whoever has it can add a machine to your swarm. `docker swarm join-token --rotate worker` makes a new one.
