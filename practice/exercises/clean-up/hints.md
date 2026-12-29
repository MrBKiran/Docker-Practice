## 1
`docker container prune` removes all stopped containers. With `--filter label=lab=clean-up` it only looks at this project's.
## 2
`docker image rm` and `docker volume rm` remove things by name.
## 3
`docker volume prune` skips volumes with a name, unless you add `--all`. That would take `keep-data` too, because no container uses it.
