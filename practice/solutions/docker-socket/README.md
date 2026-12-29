# Who can control the daemon

```bash
docker run -d --name controller -v /var/run/docker.sock:/var/run/docker.sock docker:29-cli sleep 3600
docker exec controller docker run -d --name made-from-inside alpine:3.25 sleep 3600
docker ps --filter name=made-from-inside
docker exec controller docker run --rm -v /etc/hostname:/machine:ro alpine:3.25 cat /machine > host.txt
cat host.txt
```

Instead of `/etc/hostname` it could have been `/` with write access.

**What to take away:** access to the socket is as good as being root on the machine. Mounting it read-only (`:ro`) doesn't help, because that only protects the file and not what is sent through it. Give it only to tools that you trust that much.
