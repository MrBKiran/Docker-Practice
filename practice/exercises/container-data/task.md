What a container writes goes into its own thin layer, and that layer disappears with the container. The container `old-notes` has stopped, and it holds something you still need.

1. Find out which files it added or changed since it was made. Write the full path of the file that isn't in `/tmp` into `answer.txt`.
2. Copy that file to this folder, as `rescued.txt`. The container has stopped, and it can stay that way.
3. Remove `old-notes`. Its data is gone now, apart from what you rescued.

**Done when** `rescued.txt` holds the notes and the container is gone.

Docs: [Keep data with volumes and bind mounts](https://docs.docker.com/learn/content/keep-data-with-volumes-and-bind-mounts/), [docker container cp](https://docs.docker.com/reference/cli/docker/container/cp/)
