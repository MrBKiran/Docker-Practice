n1() { docker exec node1 docker "$@" 2>/dev/null; }
role() { n1 node inspect -f '{{.Spec.Role}}' "$1"; }
want "node1 runs a swarm" "docker exec node1 docker swarm init --advertise-addr 10.88.0.11" eq "$(n1 info -f '{{.Swarm.LocalNodeState}}')" active
want "three machines are ready" "docker exec node1 docker node ls shows $(n1 node ls -q | wc -l)." eq "$(n1 node ls --format '{{.Status}}' | grep -c Ready)" 3
want "node2 is a manager" "docker exec node1 docker node promote node2" eq "$(role node2)" manager
want "node3 is a worker" "docker exec node1 docker node demote node3" eq "$(role node3)" worker
want "node3 has the label disk=ssd" "docker exec node1 docker node update --label-add disk=ssd node3" eq "$(n1 node inspect -f '{{index .Spec.Labels "disk"}}' node3)" ssd
