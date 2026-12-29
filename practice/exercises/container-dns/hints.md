## 1
`docker network connect <network> <container>` works while the container runs.
## 2
`docker network connect --alias <extra name> ...` adds a second name on that network.
## 3
If you already connected it without the extra name, use `docker network disconnect` first and connect it again.
