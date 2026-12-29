BuildKit reads the whole `Dockerfile` first and works out which steps depend on each other. Independent stages run at the same time, and a stage that nobody needs doesn't run at all. This `Dockerfile` gives it no chance: everything stands in one long line.

1. Build it once and note how long it takes: `time docker build --no-cache -t site:1.0 .`
2. Split it into stages called `css`, `js` and `docs`, and a final stage that copies `/css.txt` and `/js.txt` from them.
3. The final image doesn't need the documentation. It should still be possible to build it with `--target docs`.

**Done when** `site:1.0` builds in about the time of one step, with both files in it and without `/docs.txt`.

Docs: [BuildKit](https://docs.docker.com/build/buildkit/), [Multi-stage builds](https://docs.docker.com/build/building/multi-stage/)
