# Rootless mode and user namespaces

```bash
docker run -d --name remapped --privileged docker:29-dind --userns-remap=default
until docker exec remapped docker info > /dev/null 2>&1; do sleep 1; done
docker save alpine:3.25 | docker exec -i remapped docker load
docker exec remapped docker run -d --name inner alpine:3.25 sleep 3600
```

```bash
docker exec remapped docker exec inner id -u
pid=$(docker exec remapped docker inspect -f '{{.State.Pid}}' inner)
docker exec remapped stat -c %u /proc/$pid > answer.txt
cat answer.txt
docker exec remapped docker exec inner cat /proc/self/uid_map
```

**What to take away:** the map says that 0 inside is that high number outside, and so on for the next 65536 numbers. Somebody who breaks out of such a container has no rights on the machine. Rootless mode goes further: there, the Docker daemon itself doesn't run as root either.
