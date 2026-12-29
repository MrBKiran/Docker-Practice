The folders `app` and `shared` lie side by side. The `Dockerfile` in `app` needs a file from `shared`, but a build can't reach outside its context: `COPY ../shared/...` fails. Try it with `docker build app`.

1. Change `app/Dockerfile` so that it takes `brand.txt` from a second, named context called `shared`.
2. Build the folder `app` as `branded:1.0` and pass the folder `shared` as that context.
3. The `Dockerfile` also has a stage called `test`. Build only that far, as `branded:test`.

**Done when** both images exist. `branded:1.0` holds the brand and no test files.

Docs: [Named contexts](https://docs.docker.com/build/concepts/context/), [docker buildx build, --build-context](https://docs.docker.com/reference/cli/docker/buildx/build/#build-context), [Stop at a specific build stage](https://docs.docker.com/build/building/multi-stage/#stop-at-a-specific-build-stage)
