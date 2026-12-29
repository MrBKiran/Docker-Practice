## 1
`docker compose up -d` only replaces containers whose settings or image changed.
## 2
`scale: 3` below a service sets the number of copies. `deploy: replicas: 3` does the same.
## 3
Don't use `down` or `restart` here. They'd stop `cache` too.
