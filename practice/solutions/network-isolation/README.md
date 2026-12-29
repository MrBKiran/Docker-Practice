# Separating networks

```bash
docker network create shop-front-net
docker network create --internal shop-back-net
docker network connect shop-front-net shop-web
docker network connect shop-front-net shop-api
docker network connect shop-back-net shop-api
docker network connect shop-back-net shop-db
for c in shop-web shop-api shop-db; do docker network disconnect shop-flat $c; done
```

```bash
docker exec shop-web wget -qO- http://shop-api | head -2
docker exec shop-web nc -zv -w 2 shop-db 6379 || echo "good, no way to the database"
```

**What to take away:** a network is the simplest wall between containers. Compose makes this easy to keep, because you write down once which service is on which network.
