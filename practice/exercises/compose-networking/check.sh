P=compose-networking
nets() { insp "$(svc $P "$1")" '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}'; }
want "compose.yaml is valid" "docker compose config says what is wrong." docker compose config -q
want "all three services are running" "docker compose up -d" eq "$(for s in proxy api db; do insp "$(svc $P $s)" '{{.State.Running}}'; done | tr -d '\n')" truetruetrue
want "proxy is only on front" "It is on: $(nets proxy). Run docker compose up -d after you change the file." eq "$(nets proxy)" "${P}_front "
want "api is on both" "It is on: $(nets api)" eq "$(nets api)" "${P}_back ${P}_front "
want "db is only on back" "It is on: $(nets db)" eq "$(nets db)" "${P}_back "
want "back has no way to the internet" "Put internal: true below back." eq "$(docker network inspect -f '{{.Internal}}' ${P}_back 2>/dev/null)" true
want "the page still works" "docker compose logs proxy" page http://localhost:8080 hostname
want "proxy can't reach db" "They still share a network." not docker compose exec -T proxy nc -z -w 2 db 6379
