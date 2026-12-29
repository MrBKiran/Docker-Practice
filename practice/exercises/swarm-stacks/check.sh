n1() { docker exec node1 docker "$@" 2>/dev/null; }
s() { n1 service inspect -f "$1" demo_api; }
places() { n1 stack ps demo --filter desired-state=running --format '{{.Node}} {{.CurrentState}}'; }
moved() { local i; for i in $(seq 20); do [ "$(places | grep -c '^node3 Running')" = 4 ] && return; sleep 1; done; return 1; }
want "the stack demo is deployed" "docker exec -i node1 docker stack deploy -c - demo < stack.yaml" n1 service inspect demo_api
want "api asks for 4 copies" "deploy: replicas: 4, then deploy again." eq "$(s '{{.Spec.Mode.Replicated.Replicas}}')" 4
want "api only runs on workers" "placement: constraints: [\"node.role == worker\"]" has "$(s '{{.Spec.TaskTemplate.Placement.Constraints}}')" 'node\.role *== *worker'
want "each copy may use 32 MB" "resources: limits: memory: 32M" eq "$(s '{{.Spec.TaskTemplate.Resources.Limits.MemoryBytes}}')" 33554432
want "node2 is being emptied" "docker exec node1 docker node update --availability drain node2" eq "$(n1 node inspect -f '{{.Spec.Availability}}' node2)" drain
want "all 4 copies run, none of them on node2" "docker exec node1 docker stack ps demo shows where they are." moved
