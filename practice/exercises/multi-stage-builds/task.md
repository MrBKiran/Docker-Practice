This Go app needs a compiler to build, but not to run. Right now the image ships the whole compiler.

1. Build it as `big:1.0` and look at its size: `docker image ls big:1.0`
2. Change the `Dockerfile` so that one stage compiles the program, and the final stage holds little more than the program itself.
3. Build that as `small:1.0`. Run it in the background as `small`, with port 8000 of the container on 8080.

**Done when** `small:1.0` is less than a tenth of the size of `big:1.0`, and the page answers.

Docs: [Multi-stage builds](https://docs.docker.com/build/building/multi-stage/)
