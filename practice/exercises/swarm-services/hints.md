## 1
`docker service create --name web --replicas 2 nginx:alpine`
## 2
`docker service scale web=3` changes the number of copies.
## 3
The containers have names like `web.1.abc...`. `docker ps -q --filter name=web. | head -1` gives you one of them.
