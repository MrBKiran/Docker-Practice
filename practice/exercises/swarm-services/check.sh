three() { local i; for i in $(seq 15); do [ "$(docker service ls --filter name=web --format '{{.Replicas}}' | head -1)" = 3/3 ] && return; sleep 1; done; return 1; }
want "your engine is in swarm mode" "docker swarm init" eq "$(docker info -f '{{.Swarm.LocalNodeState}}')" active
want "the service web exists" "docker service create --name web ... nginx:alpine" docker service inspect web
want "it asks for 3 copies" "docker service scale web=3" eq "$(docker service inspect -f '{{.Spec.Mode.Replicated.Replicas}}' web 2>/dev/null)" 3
want "3 copies are running" "docker service ps web shows what is wrong." three
want "one was replaced" "Remove one container of the service with docker rm -f, then look at docker service ps web." atleast "$(docker service ps --filter desired-state=shutdown -q web 2>/dev/null | wc -l)" 1
