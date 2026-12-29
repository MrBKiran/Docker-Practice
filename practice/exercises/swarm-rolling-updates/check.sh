s() { docker service inspect -f "$1" shop 2>/dev/null; }
settled() { local i; for i in $(seq 40); do [ "$(s '{{with .UpdateStatus}}{{.State}}{{end}}')" = rollback_completed ] && return; sleep 1; done; return 1; }
four() { local i; for i in $(seq 20); do [ "$(docker service ps --filter desired-state=running --format '{{.Image}} {{.CurrentState}}' shop | grep -c '^shop:2 Running')" = 4 ] && return; sleep 1; done; return 1; }
want "the service shop exists" "docker service create --name shop --replicas 4 ... shop:1" docker service inspect shop
want "it updates one copy at a time" "--update-parallelism 1" eq "$(s '{{.Spec.UpdateConfig.Parallelism}}')" 1
want "it goes back when an update fails" "--update-failure-action rollback" eq "$(s '{{.Spec.UpdateConfig.FailureAction}}')" rollback
want "an update failed and was taken back" "Update to shop:3 and wait. docker service inspect --pretty shop shows the state." settled
want "all 4 copies run shop:2" "docker service ps shop. Did you update to shop:2 before shop:3?" four
