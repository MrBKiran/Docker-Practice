# containerd, shim and runc

```bash
docker run -d --name traced alpine:3.25 sleep 4321
pid=$(docker inspect -f '{{.State.Pid}}' traced)
docker run --rm --pid=host alpine:3.25 ps -o pid,ppid,args | grep -E "PID|^ *$pid " 
```

```bash
parent=$(docker run --rm --pid=host alpine:3.25 awk '/^PPid/ {print $2}' /proc/$pid/status)
docker run --rm --pid=host alpine:3.25 ps -o pid,args | grep "^ *$parent "
echo containerd-shim-runc-v2 > answer.txt
docker inspect -f '{{.HostConfig.Runtime}}' traced > runtime.txt
```

**What to take away:** you don't see `runc` in the list, because it leaves as soon as the container runs. The shim stays as the parent. That's why a container can go on running while `dockerd` restarts, if the setting `live-restore` is on.
