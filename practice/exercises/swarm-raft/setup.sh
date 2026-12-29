. "$ROOT/lib/swarm.sh"
start_nodes alpine:3.25
join_nodes manager
for _ in $(seq 20); do [ "$(docker exec node1 docker node ls --format '{{.ManagerStatus}}' | grep -cE 'Leader|Reachable')" = 3 ] && break; sleep 1; done
