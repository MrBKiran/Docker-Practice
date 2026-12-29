Three containers called `lamp`, `desk` and `chair` run on your engine. One takes far more memory than the others, and another keeps the processor busy.

1. Find the one that uses the most memory, and write its name into `memory.txt`.
2. Find the one that uses the most processor time, and write its name into `cpu.txt`.
3. Without stopping it, limit that second one to a tenth of a processor.
4. A fourth container, `window`, isn't there any more. Find out from Docker's events with which exit code it ended, and write the code into `answer.txt`.

**Done when** the three answers are right and the limit is in place.

Docs: [Runtime metrics](https://docs.docker.com/engine/containers/runmetrics/), [docker container stats](https://docs.docker.com/reference/cli/docker/container/stats/), [docker system events](https://docs.docker.com/reference/cli/docker/system/events/)
