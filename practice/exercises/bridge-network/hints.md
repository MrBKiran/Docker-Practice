## 1
`docker network create --subnet <range> <name>` makes a bridge network, because bridge is the default kind.
## 2
`docker run` takes `--network <name>` and `--ip <address>`. A fixed address only works on a network whose subnet you chose.
## 3
`docker exec visitor wget -qO- http://10.77.0.50` prints a page. `docker network inspect lab-net` shows who is connected.
