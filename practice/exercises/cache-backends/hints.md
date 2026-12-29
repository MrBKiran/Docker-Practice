## 1
The two options are `--cache-to` and `--cache-from`, and both take `type=registry,ref=<name in the registry>`.
## 2
Normally only the layers of the final image are exported. `mode=max` exports those of every stage.
## 3
In the second build, use `--cache-from` with the same `ref`. Look for `CACHED` at the slow step.
