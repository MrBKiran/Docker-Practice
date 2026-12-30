## 1
The two options are `--cache-to` and `--cache-from`, and both take `type=registry,ref=<name in the registry>`.
## 2
Normally only the layers of the final image are exported. `mode=max` exports those of every stage.
## 3
In the second build, use `--cache-from` with the same `ref`. If the slow step really runs, the output has a line that ends in `slow step`, with a time in front, and it takes 8 seconds. From the cache, it's fetched in a moment.
