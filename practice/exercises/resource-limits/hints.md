## 1
`--memory 64m --memory-swap 64m` allows 64 MB in total and no swap on top.
## 2
The other two are `--cpus` and `--pids-limit`.
## 3
`docker inspect -f '{{.State.OOMKilled}} {{.State.ExitCode}}' hungry` shows whether the memory limit ended it. OOM means "out of memory".
