# Secrets in a swarm

```bash
printf 'old-key' | docker secret create api_key_v1 -
docker service create --name reader --secret source=api_key_v1,target=api_key alpine:3.25 sleep 86400
docker exec "$(docker ps -q --filter label=com.docker.swarm.service.name=reader)" cat /run/secrets/api_key; echo
```

```bash
printf 'new-key' | docker secret create api_key_v2 -
docker service update --secret-rm api_key_v1 --secret-add source=api_key_v2,target=api_key reader
docker secret rm api_key_v1
docker exec "$(docker ps -q --filter label=com.docker.swarm.service.name=reader | head -1)" cat /run/secrets/api_key; echo
```

**What to take away:** the swarm keeps secrets in memory on the machines that need them, never on their disks. For settings that aren't secret, `docker config` works in the same way, also with versions in the names.
