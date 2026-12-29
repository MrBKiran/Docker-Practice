# The routing mesh

```bash
docker exec node1 docker service create --name front --replicas 1 \
  --publish published=8080,target=80 traefik/whoami
docker exec node1 docker service create --name direct --replicas 1 \
  --constraint node.hostname==node3 \
  --publish published=8090,target=80,mode=host traefik/whoami
sleep 3
```

```bash
docker exec node1 wget -qO- -T 5 http://10.88.0.13:8090 | head -1
for n in 1 2 3; do docker exec node1 wget -qO- -T 5 http://10.88.0.1$n:8080 | head -1 || true; done
```

**What to take away:** with the mesh you can put a simple load balancer in front and send it to any machine. The mode `host` is for when you need to know exactly which machine answers, or when the app has to see the visitor's real address.
