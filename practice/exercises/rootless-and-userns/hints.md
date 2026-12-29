## 1
`docker logs remapped` ends with "API listen on ..." when the engine is ready.
## 2
`docker exec remapped docker inspect -f '{{.State.Pid}}' inner` gives the process number as `remapped` sees it.
## 3
`docker exec remapped stat -c %u /proc/<that number>` prints the user number that owns the process.
