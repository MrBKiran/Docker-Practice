The container `silent` holds one program and nothing else: no shell, no `ls`, no `ps`. You still have to look inside while it runs. A container is just a process in its own namespaces, and another container can join them.

1. Try `docker exec silent sh`. It fails, because there is no `sh`.
2. Start `alpine:3.25` as `detective` in the background, running `sleep 3600`. Let it share the process list **and** the network of `silent`.
3. From `detective`, find out on which port the program listens, and write the number into `answer.txt`.
4. From `detective`, list the files at the root of `silent`, and save the list as `files.txt`. You can reach them through `/proc/1/root/`.

**Done when** you have both, and `silent` never stopped.

Docs: [Container networks](https://docs.docker.com/engine/network/#container-networks), [PID settings](https://docs.docker.com/reference/cli/docker/container/run/#pid)
