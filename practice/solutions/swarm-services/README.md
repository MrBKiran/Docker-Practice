# Services and tasks

```bash
docker swarm init --advertise-addr 127.0.0.1
docker service create --name web --replicas 2 nginx:alpine
docker service scale web=3
```

```bash
docker rm -f "$(docker ps -q --filter name=web. | head -1)"
sleep 8
docker service ps web
```

**What to take away:** each copy is a task. When its container fails, the swarm doesn't repair it. It makes a new task in the same place. You say how things should be, and the swarm keeps working towards that.
