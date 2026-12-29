from() { docker exec client wget -qO- -T 3 "http://$1"; }
want "api is on chat-net" "docker network connect chat-net api" on_network api chat-net
want "client is on chat-net" "docker run -d --name client --network chat-net alpine:3.25 sleep 3600" on_network client chat-net
want "client reaches http://api" "docker exec client wget -qO- http://api" from api
want "client reaches http://backend" "Connect api with --alias backend." from backend
want "api never stopped" "Connect it while it runs. lab reset gives you the first one back." eq "$(insp api '{{.State.StartedAt}}')" "$(cat .api-started 2>/dev/null)"
