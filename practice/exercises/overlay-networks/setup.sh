. "$ROOT/lib/swarm.sh"
start_nodes alpine:3.25 traefik/whoami:latest
join_nodes worker
