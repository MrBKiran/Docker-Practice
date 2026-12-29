## 1
`docker exec node1 docker service create --name front --publish published=8080,target=80 traefik/whoami`
## 2
Add `mode=host` to the `--publish` value to open the port only where the container runs.
## 3
`--constraint node.hostname==node3` tells the swarm where a service may run.
