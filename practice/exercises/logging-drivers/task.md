Docker keeps what a container prints in a file, and by default that file may grow until the disk is full.

1. Run `alpine:3.25` as `chatty` in the background with the command `sh -c 'while true; do date; sleep 1; done'`. Use the driver `json-file` with files of 1 MB at most, and 3 of them at most.
2. Run the same command as `compact`, with the driver `local`, which rotates by itself and takes less space.
3. Run it once more as `silent-one`, with a driver that keeps nothing. Then try `docker logs silent-one`, and save its error message as `error.txt`.

**Done when** the three containers run with these drivers.

Docs: [Configure logging drivers](https://docs.docker.com/engine/logging/configure/), [JSON File logging driver](https://docs.docker.com/engine/logging/drivers/json-file/)
