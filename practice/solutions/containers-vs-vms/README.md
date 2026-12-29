# Containers and virtual machines

```bash
docker run -d --name guest alpine:3.25 sleep 3600
docker exec guest uname -r > kernel.txt
```

The same kernel answers in the container and outside it. A virtual machine would show its own.

```bash
docker top guest
docker top guest -o pid | tail -1 > answer.txt
```

`docker inspect` knows the number too:

```bash
docker inspect -f '{{.State.Pid}}' guest
```

**What to take away:** `sleep` is one process with two numbers. It is 1 inside, because the container has its own process list, and something else outside, because the machine runs it like any other process.
