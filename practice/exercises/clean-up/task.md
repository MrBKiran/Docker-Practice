An earlier project left a mess. Everything it made has the label `lab=clean-up`. Remove the leftovers and keep what is still in use.

1. Remove the three stopped containers.
2. Remove the images `junk:1` and `junk:2`.
3. Remove the volume `junk-data`.
4. Keep the running container `keep-me`, and the volume `keep-data`, which holds something you want later.

Before you remove anything, look at what is there: `docker ps -a`, `docker image ls`, `docker volume ls` and `docker system df`.

**Done when** only `keep-me` and `keep-data` are left.

Docs: [Prune unused Docker objects](https://docs.docker.com/engine/manage-resources/pruning/)
