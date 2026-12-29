## 1
`docker exec node1 docker swarm init --advertise-addr 10.88.0.11`. The answer contains the command that the others need.
## 2
Lost the command? `docker exec node1 docker swarm join-token worker` shows it again.
## 3
`docker node promote <node>` and `docker node update --label-add <name>=<value> <node>` both run on a manager.
