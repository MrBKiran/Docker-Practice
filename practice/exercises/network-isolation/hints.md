## 1
Two containers can talk when they share a network. `shop-api` has to be on both.
## 2
`docker network create --internal <name>` makes a network without a way out.
## 3
Test with `docker exec shop-web nc -zv -w 2 shop-db 6379`. "bad address" means that the name can't be found, which is what you want here.
