P=project-incident
cfg() { docker compose config --format json 2>/dev/null | jq -r "$1"; }
start=$ROOT/exercises/project-incident/start
code_same() { local f; for f in proxy.conf db/init.sql api/app.py api/worker.py api/database.py; do cmp -s "$f" "$start/$f" || return 1; done; }
stays_up() { local a; a=$(insp "$(svc $P worker)" '{{.State.StartedAt}}'); running "$(svc $P worker)" || return 1; sleep 3; [ "$(insp "$(svc $P worker)" '{{.State.StartedAt}} {{.State.Running}}')" = "$a true" ]; }
want "the code is as it was" "The mistakes are only in compose.yaml and api/Dockerfile. lab reset gives you the original files." code_same
want "db is healthy" "docker compose ps -a, then docker compose logs db" healthy "$(svc $P db)"
want "api is running" "docker compose logs api. Did you build again after a change to the Dockerfile? docker compose up -d --build" svc_running $P api
want "api is healthy" "docker inspect -f '{{json .State.Health}}' on its container shows what the check says." healthy "$(svc $P api)"
want "http://localhost:8080/orders answers" "docker compose ps shows the ports of web. docker compose logs web" page http://localhost:8080/orders 'desk lamps'
want "the order from Sunday night is still there" "It was only in the volume. lab reset starts the incident again, with the order in place." page http://localhost:8080/orders 'Sunday night'
want "worker keeps running" "docker inspect shows its exit code and whether it ran out of memory." stays_up
want "worker has a limit of 128 MB at most" "It has $(insp "$(svc $P worker)" '{{.HostConfig.Memory}}') bytes, and 0 means no limit." eq "$(m=$(insp "$(svc $P worker)" '{{.HostConfig.Memory}}'); [ "${m:-0}" -gt 0 ] && [ "$m" -le 134217728 ] && echo yes)" yes
want "worker packs the orders" "docker compose logs worker" page http://localhost:8080/orders '"packed":true'
want "web can't reach db" "api joins both networks, and web stays on front." not docker compose exec -T web nc -z -w 2 db 5432
want "incident.md has a line for each cause" "One line for each of the six." atleast "$(grep -c '[a-z]' incident.md 2>/dev/null || echo 0)" 6
