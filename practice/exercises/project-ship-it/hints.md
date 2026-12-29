## 1
Reuse what you have: the stages from "Write a pipeline", the user from "Run an app without root", the health check from "Notice an app that hangs", and the update settings from "Update without downtime".
## 2
Below `deploy:` you need `replicas`, `resources` and `update_config` with `order: start-first`, `failure_action: rollback` and a `monitor` time that is longer than your health check needs to fail.
## 3
`docker stack deploy` returns before the update is done. Afterwards, wait until all copies run the new image: `docker service ps ship_api --filter desired-state=running --format '{{.Image}} {{.CurrentState}}'`. Give up when `docker service inspect -f '{{.UpdateStatus.State}}' ship_api` says `rollback_completed`.
