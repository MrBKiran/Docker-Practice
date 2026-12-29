Docker can start a container again when it stops. How often depends on the restart policy.

1. Run a container called `flaky` in the background from `alpine:3.25`, with the command `sh -c 'echo trying; sleep 1; exit 1'`. Let Docker restart it after a failure, but no more than 3 times.
2. Run `nginx:alpine` in the background as `steady`. It should come back after a crash or when Docker restarts, but stay off when you stop it yourself.
3. Watch `flaky` with `docker ps -a` until Docker gives up.

**Done when** `flaky` was restarted 3 times and has stopped, and `steady` runs with the right policy.

Docs: [Start containers automatically](https://docs.docker.com/engine/containers/start-containers-automatically/)
