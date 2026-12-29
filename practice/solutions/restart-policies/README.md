# Restart policies

```bash
docker run -d --name flaky --restart on-failure:3 alpine:3.25 sh -c 'echo trying; sleep 1; exit 1'
docker run -d --name steady --restart unless-stopped nginx:alpine
sleep 12
docker ps -a --filter name=flaky --filter name=steady
docker logs flaky
```

`trying` appears four times: the first start and three restarts.

**What to take away:** you can change the policy of a container that already exists, without replacing it: `docker update --restart unless-stopped <name>`.
