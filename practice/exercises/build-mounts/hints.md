## 1
`RUN --mount=type=cache,target=<folder> <command>` gives the command a folder that is still there next time.
## 2
`--no-cache-dir` tells pip not to keep a cache at all, so it has to go.
## 3
A `RUN` can have several mounts. `--mount=type=bind,source=requirements.txt,target=/tmp/requirements.txt` lends the file.
