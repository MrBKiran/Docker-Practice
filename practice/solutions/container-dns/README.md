# Finding containers by name

```bash
docker network create chat-net
docker network connect --alias backend chat-net api
docker run -d --name client --network chat-net alpine:3.25 sleep 3600
docker exec client wget -qO- http://api | head -3
docker exec client wget -qO- http://backend | head -3
docker exec client nslookup backend
```

**What to take away:** Docker answers these names itself, at the address 127.0.0.11 inside each container. Several containers can share one alias, and then the name leads to any of them.
