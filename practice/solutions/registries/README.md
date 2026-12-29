# Pushing and pulling

```bash
docker run -d --name my-registry -p 5000:5000 registry:3
sleep 2
docker tag nginx:alpine localhost:5000/team/web:1.0
docker push localhost:5000/team/web:1.0
```

```bash
docker image rm localhost:5000/team/web:1.0
docker pull localhost:5000/team/web:1.0
curl -s localhost:5000/v2/_catalog
curl -s localhost:5000/v2/team/web/tags/list
```

**What to take away:** pushing to Docker Hub works the same way, with `docker login` first and a name like `yourname/web:1.0`. Docker accepts a registry without encryption only on `localhost`. Anywhere else it expects HTTPS.
