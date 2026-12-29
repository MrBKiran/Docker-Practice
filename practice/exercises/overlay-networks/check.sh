on() { local n=$1; shift; docker exec "$n" docker "$@" 2>/dev/null; }
want "wide is an overlay network that containers may join" "docker exec node1 docker network create --driver overlay --attachable wide" eq "$(on node1 network inspect -f '{{.Driver}} {{.Attachable}}' wide)" "overlay true"
want "left runs on node2 in that network" "docker exec node2 docker run -d --name left --network wide traefik/whoami" has "$(on node2 inspect -f '{{.State.Running}} {{json .NetworkSettings.Networks}}' left)" '^true .*"wide"'
want "right runs on node3 in that network" "docker exec node3 docker run -d --name right --network wide alpine:3.25 sleep 3600" has "$(on node3 inspect -f '{{.State.Running}} {{json .NetworkSettings.Networks}}' right)" '^true .*"wide"'
want "right reaches left by name" "docker exec node3 docker exec right wget -qO- http://left" on node3 exec right wget -qO- -T 5 http://left
want "page.txt holds the answer" "Save it with > page.txt" file_has page.txt '^Host: left'
