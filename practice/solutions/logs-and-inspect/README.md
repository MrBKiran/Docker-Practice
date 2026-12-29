# Looking inside: logs, inspect, stats

```bash
docker ps -a --filter name=orders
docker inspect -f '{{.State.ExitCode}}' orders > answer.txt
docker logs orders
```

The log says that `ORDERS_REGION` is missing. A container's variables are fixed when it's made, so replace it:

```bash
docker rm orders
docker run -d --name orders -e ORDERS_REGION=south orders:1.0
sleep 1
docker logs orders
```

**What to take away:** for a container that won't stay up, go in this order: `docker ps -a` for the exit code, `docker logs` for the reason, `docker inspect` for the settings it really got.
