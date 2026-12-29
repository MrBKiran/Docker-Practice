# Helpers for the setup of the Swarm exercises. Sourced by setup.sh files.

# Remembers whether this exercise is the one that turns swarm mode on, so that
# "lab reset" and "lab clean" only leave a swarm that the lab started.
note_swarm() {
  [ "$(docker info -f '{{.Swarm.LocalNodeState}}')" = active ] || touch "$WORK_ROOT/.swarm"
}

swarm_on() {
  note_swarm
  [ "$(docker info -f '{{.Swarm.LocalNodeState}}')" = active ] || docker swarm init --advertise-addr 127.0.0.1
}

# start_nodes <image>...   Three small machines (Docker engines in containers), called
# node1, node2 and node3, with fixed addresses and with these images on board.
start_nodes() {
  local n tar
  docker network create --subnet 10.88.0.0/24 swarm-lab
  for n in 1 2 3; do
    docker run -d --privileged --name "node$n" --hostname "node$n" \
      --network swarm-lab --ip "10.88.0.1$n" -e DOCKER_TLS_CERTDIR= docker:29-dind --tls=false
  done
  tar=$(mktemp); docker save "$@" -o "$tar"
  for n in 1 2 3; do
    for _ in $(seq 60); do docker exec "node$n" docker info && break; sleep 1; done
    docker exec -i "node$n" docker load <"$tar"
  done >/dev/null 2>&1
  rm -f "$tar"
}

# join_nodes worker|manager   Makes one swarm out of them, with node1 as its first manager.
join_nodes() {
  local token n
  docker exec node1 docker swarm init --advertise-addr 10.88.0.11
  token=$(docker exec node1 docker swarm join-token -q "$1")
  for n in 2 3; do docker exec "node$n" docker swarm join --token "$token" 10.88.0.11:2377; done
}
