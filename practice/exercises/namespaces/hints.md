## 1
`--pid container:silent` shares the process list, and `--network container:silent` shares the network.
## 2
`docker exec detective ps` shows the program as process 1. `docker exec detective netstat -tln` shows open ports.
## 3
`docker exec detective ls /proc/1/root/ > files.txt`
