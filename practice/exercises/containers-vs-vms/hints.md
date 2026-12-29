## 1
`docker run -d --name <name> <image> <command>` starts a container in the background.
## 2
`docker exec guest <command>` runs one more command in a container that is already running.
## 3
In the output of `docker top guest`, the column `PID` is the number the machine uses. `docker exec guest ps` shows the number inside the container.
