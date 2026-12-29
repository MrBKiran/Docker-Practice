## 1
`docker network create --driver overlay --attachable wide`, run on `node1`.
## 2
`docker exec node2 docker run -d --name left --network wide traefik/whoami`
## 3
Two `docker exec` in a row: `docker exec node3 docker exec right wget -qO- http://left > page.txt`
