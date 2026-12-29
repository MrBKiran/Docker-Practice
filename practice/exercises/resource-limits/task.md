Without limits, one container can use up the whole machine. Set some, and see what happens when a container hits one.

1. Run `alpine:3.25` in the background as `hungry` with the command `tail /dev/zero`, which wants more and more memory. Give it 64 MB at most, swap included. Look at how it ends with `docker inspect hungry`.
2. Run `nginx:alpine` in the background as `polite` with at most 128 MB of memory, half a processor and 100 processes.
3. Look at `docker stats --no-stream polite`. Write the memory limit it shows into `answer.txt`, with its unit.

**Done when** `hungry` was stopped for using too much memory, and `polite` runs within its limits.

Docs: [Resource constraints](https://docs.docker.com/engine/containers/resource_constraints/)
