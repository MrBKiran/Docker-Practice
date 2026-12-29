## 1
`-v /var/run/docker.sock:/var/run/docker.sock` mounts the socket.
## 2
`docker exec controller docker run ...` runs the `docker` command inside. It talks to your daemon.
## 3
Mount the machine's file into a new container: `docker exec controller docker run --rm -v /etc/hostname:/machine:ro alpine:3.25 cat /machine`
