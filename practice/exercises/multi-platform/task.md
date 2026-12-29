Most servers have an Intel or AMD processor (`amd64`). Newer Macs and many cloud servers use ARM (`arm64`). Make one image name that works on both.

1. Change the `Dockerfile` so that the compiler always runs on the platform you're on, and makes a program for the platform that is asked for. Then no emulation is needed.
2. Build `anywhere:1.0` for `linux/amd64` and `linux/arm64` in one go.
3. Look at the result: `docker image ls --tree`

**Done when** `anywhere:1.0` holds both platforms, each with a program made for it.

Docs: [Multi-platform builds, cross-compilation](https://docs.docker.com/build/building/multi-platform/#cross-compilation)
