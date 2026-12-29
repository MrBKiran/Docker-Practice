## 1
The flag is `-p <port on your machine>:<port in the container>`.
## 2
Both containers can use port 80 inside, because each has its own network. Only the port on your machine has to be different.
## 3
"port is already allocated" means something already uses that port on your machine. `docker ps` shows which container.
