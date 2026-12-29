# Memory and CPU limits

```bash
docker run -d --name hungry --memory 64m --memory-swap 64m alpine:3.25 tail /dev/zero
sleep 3
docker inspect -f 'out of memory: {{.State.OOMKilled}}, exit code {{.State.ExitCode}}' hungry
```

```bash
docker run -d --name polite --memory 128m --cpus 0.5 --pids-limit 100 nginx:alpine
docker stats --no-stream polite
echo 128MiB > answer.txt
```

**What to take away:** a container that uses too much processor time is slowed down, and one that uses too much memory is killed. Exit code 137 is 128 plus 9, the number of the kill signal. `docker update` changes the limits of a running container.
