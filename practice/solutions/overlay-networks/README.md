# Overlay networks

```bash
docker exec node1 docker network create --driver overlay --attachable wide
docker exec node2 docker run -d --name left --network wide traefik/whoami
docker exec node3 docker run -d --name right --network wide alpine:3.25 sleep 3600
sleep 2
docker exec node3 docker exec right wget -qO- http://left > page.txt
cat page.txt
```

**What to take away:** the machines pack the containers' traffic into packets of their own (VXLAN, port 4789). It isn't encrypted unless you add `--opt encrypted`, so do that when the machines talk over a network you don't trust.
