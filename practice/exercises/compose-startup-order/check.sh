cfg() { docker compose config --format json 2>/dev/null | jq -r "$1"; }
fresh() { docker compose -p startup-check down -v; docker compose -p startup-check up -d; local r=$?; sleep 2; return $r; }
want "compose.yaml is valid" "docker compose config says what is wrong." docker compose config -q
want "db has a health check" "Add healthcheck: with a test: below db." filled "$(cfg '.services.db.healthcheck.test // empty')"
want "report waits until db is healthy" "depends_on: db: condition: service_healthy" eq "$(cfg '.services.report.depends_on.db.condition')" service_healthy
want "report has no restart policy" "Waiting is better than crashing until it works." eq "$(cfg '.services.report.restart // "no"')" no
want "a start from nothing works" "I started a second copy from scratch and it failed. Try docker compose down -v and up yourself. Hint 3 names a trap." fresh
want "report read the database" "docker compose logs report" has "$(docker logs "$(svc startup-check report)" 2>&1)" 'report is ready'
docker compose -p startup-check down -v >/dev/null 2>&1
