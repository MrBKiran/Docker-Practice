# Sharing the cache

```bash
docker buildx build --push -t localhost:5000/slow-app:1.0 \
  --cache-to type=registry,ref=localhost:5000/slow-app:buildcache,mode=max .
```

```bash
docker buildx prune --all --force > /dev/null
docker buildx build --progress=plain -t localhost:5000/slow-app:1.0 \
  --cache-from type=registry,ref=localhost:5000/slow-app:buildcache . 2>&1 | tee second-build.txt
```

**What to take away:** in a real pipeline you use both options in every build, so each run leaves a fresh cache for the next. GitHub Actions has a cache of its own that BuildKit can use: `type=gha`.
