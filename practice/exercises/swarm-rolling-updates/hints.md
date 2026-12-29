## 1
The options all start with `--update-`: `--update-parallelism`, `--update-delay`, `--update-monitor` and `--update-failure-action`.
## 2
`docker service update --image shop:2 shop` starts an update.
## 3
`docker service inspect --pretty shop` shows the state of the last update. `docker service ps shop` shows which copies failed.
