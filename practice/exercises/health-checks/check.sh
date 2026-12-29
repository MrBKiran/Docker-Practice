hc() { image_cfg guarded:1.0 "{{with .Config.Healthcheck}}{{$1}}{{end}}"; }
notices() {
  docker rm -f guarded-check; docker run -d --name guarded-check guarded:1.0 || return 1
  healthy guarded-check || return 1
  docker exec guarded-check wget -qO- http://127.0.0.1:8000/freeze || return 1
  local i; for i in $(seq 25); do [ "$(insp guarded-check '{{.State.Health.Status}}')" = unhealthy ] && return; sleep 1; done; return 1
}
want "guarded:1.0 has a health check" "Add HEALTHCHECK to the Dockerfile and build again." filled "$(hc .Test)"
want "it runs every 2 seconds, waits 2 seconds, and gives up after 2 failures" "It has: every $(hc .Interval), waits $(hc .Timeout), $(hc .Retries) failures" eq "$(hc '.Interval') $(hc '.Timeout') $(hc '.Retries')" "2s 2s 2"
want "guarded is healthy" "docker inspect -f '{{json .State.Health}}' guarded shows what the check says." healthy guarded
want "http://localhost:8080 answers" "Publish port 8000 of the container on 8080." page http://localhost:8080 ok
want "a frozen app is noticed" "I froze a copy and Docker still called it healthy. Does the check ask /health, and does it end with 1 when that fails?" notices
docker rm -f guarded-check >/dev/null 2>&1
