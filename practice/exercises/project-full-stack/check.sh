P=project-full-stack
cfg() { docker compose config --format json 2>/dev/null | jq -r "$1"; }
note="checked-$RANDOM$RANDOM"
add() { curl -fsS -m 5 -X POST -d "$note" http://localhost:8080/api/notes; }
again() { docker compose down && docker compose up -d --wait; }
pw() { answer db_password.txt; }
want "compose.yaml is valid" "docker compose config says what is wrong." docker compose config -q
want "it has the services api, db and web" "docker compose config --services lists them." eq "$(docker compose config --services 2>/dev/null | sort | tr '\n' ' ')" "api db web "
want "all three are running" "docker compose up -d --build --wait, then docker compose ps -a" eq "$(for s in web api db; do insp "$(svc $P $s)" '{{.State.Running}}'; done | tr -d '\n')" truetruetrue
want "http://localhost:8080 shows the page" "Publish port 80 of web on 8080." page http://localhost:8080 '<h1>Notes'
want "nothing else is published" "Only web needs ports:. The others talk over the networks." eq "$(cfg '[.services[].ports[]?.published] | join(" ")')" 8080
want "you can save a note" "docker compose logs web api" add
want "the notes survive when everything is replaced" "I ran docker compose down and up -d --wait, and it failed or my note was gone. db needs a named volume at /var/lib/postgresql." again
want "my note is still there" "db needs a named volume at /var/lib/postgresql." page http://localhost:8080/api/notes "$note"
want "the password is in db_password.txt and not in compose.yaml" "Declare db_password.txt as a secret." eq "$([ -n "$(pw)" ] && ! grep -qF "$(pw)" compose.yaml && echo yes)" yes
want "no container shows the password in its settings" "docker inspect shows it. Use the variables that end in _FILE." eq "$(docker inspect "$(svc $P web)" "$(svc $P api)" "$(svc $P db)" 2>/dev/null | grep -cF "$(pw | grep . || echo '{')")" 0
want "web can't reach db" "Put them on different networks. api belongs to both." not docker compose exec -T web nc -z -w 2 db 5432
want "api and db have health checks, and both are healthy" "healthcheck: in compose.yaml or HEALTHCHECK in the Dockerfile" eq "$(insp "$(svc $P api)" '{{with .State.Health}}{{.Status}}{{end}}') $(insp "$(svc $P db)" '{{with .State.Health}}{{.Status}}{{end}}')" "healthy healthy"
want "api waits for db, and web waits for api" "depends_on with condition: service_healthy" eq "$(cfg '[.services.api.depends_on.db.condition, .services.web.depends_on.api.condition] | join(" ")')" "service_healthy service_healthy"
want "api doesn't run as root" "Create a user in api/Dockerfile, then USER." differ "$(docker compose exec -T api id -u 2>/dev/null | tr -d '\r')" 0
want "everything restarts unless you stop it" "restart: unless-stopped on all three" eq "$(cfg '[.services[].restart] | unique | join(" ")')" unless-stopped
want "everything has a memory limit" "mem_limit: 256m, for example, on all three" eq "$(cfg '[.services[] | select((.mem_limit // .deploy.resources.limits.memory) == null)] | length')" 0
