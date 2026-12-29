. "$ROOT/lib/swarm.sh"
swarm_on
docker run -d --name ship-registry -p 5000:5000 registry:3
