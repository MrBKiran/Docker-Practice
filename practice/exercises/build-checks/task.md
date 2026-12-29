Docker can look over a `Dockerfile` without building it. This one works, more or less, but Docker has a lot to say about it.

1. Run the checks: `docker build --check .`
2. Fix each point in the `Dockerfile`. Don't switch any check off.
3. Build the result as `checked:1.0`.

**Done when** the checks find nothing, and `docker run --rm checked:1.0` still prints its line.

Docs: [Checking your build configuration](https://docs.docker.com/build/checks/), [Build checks reference](https://docs.docker.com/reference/build-checks/)
