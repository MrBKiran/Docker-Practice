P=compose-updates
want "the page says version 2.0" "Change the image of web, then docker compose up -d" page http://localhost:8080 'version 2\.0'
want "three workers are running" "There are $(docker compose ps -q worker 2>/dev/null | wc -l)." eq "$(docker compose ps -q --status running worker 2>/dev/null | wc -l)" 3
want "compose.yaml asks for three" "Write it into the file, so that the next up doesn't undo it." eq "$(docker compose config --format json 2>/dev/null | jq -r '.services.worker | (.scale // .deploy.replicas) | tostring')" 3
want "cache never stopped" "lab reset gives you a new try." eq "$(insp "$(svc $P cache)" '{{.State.StartedAt}}')" "$(cat .cache-started 2>/dev/null)"
want "the basket is still there" "docker compose exec cache redis-cli get basket" has "$(docker compose exec -T cache redis-cli get basket 2>/dev/null)" '3 lamps'
