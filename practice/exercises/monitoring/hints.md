## 1
`docker stats` shows live numbers for all running containers. With `--no-stream` it prints them once.
## 2
`docker update --cpus 0.1 <name>` changes the limit of a running container.
## 3
`docker events --since 2h --until 0s --filter container=window` prints what happened to it. Look for `die`. If you started this exercise longer ago, use a longer time.
