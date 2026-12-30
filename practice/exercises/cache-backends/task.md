The build cache lives on one machine. A build server often starts empty, so it does everything again. Store the cache in a registry, and any machine can use it. A registry runs at `localhost:5000`.

1. Build this folder and push the image as `localhost:5000/slow-app:1.0`. In the same build, export the cache to `localhost:5000/slow-app:buildcache`, for all stages and not only the last one.
2. Pretend to be a new machine: empty your build cache with `docker buildx prune --all --force`.
3. Change the text in `footer.txt`. Only the last stage uses it, so the slow step has no reason to run again.
4. Build again and use the cache from the registry. Save the output in `second-build.txt`, like this: `docker buildx build --progress=plain ... . 2>&1 | tee second-build.txt`

**Done when** the second build took the slow step from the cache.

Docs: [Cache storage backends](https://docs.docker.com/build/cache/backends/), [Registry cache](https://docs.docker.com/build/cache/backends/registry/)
