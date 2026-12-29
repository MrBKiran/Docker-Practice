# What docker run does

```bash
docker run --name hello hello-world
docker run --name greeter alpine:3.25 echo "Docker says hi"
```

`docker ps` lists only running containers, so it shows neither. Add `-a` to see all of them:

```bash
docker ps
docker ps -a
```

**What to take away:** a container lives as long as its main command. `echo` finishes at once, so the container does too. It stays on the list until you remove it.
