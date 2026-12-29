## 1
`docker inspect -f '{{.State.Pid}}' traced` gives you the number to look for in the first column.
## 2
The parent's number is in the second column of that line. Look for a line with that number in the first column.
## 3
The runtime is in `.HostConfig.Runtime`. `docker info` lists all that your engine knows.
