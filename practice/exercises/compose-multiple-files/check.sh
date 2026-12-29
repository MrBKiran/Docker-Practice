dev() { docker compose config --format json 2>/dev/null | jq -r "$1"; }
prod() { docker compose -f compose.yaml -f compose.prod.yaml config --format json 2>/dev/null | jq -r "$1"; }
want "compose.yaml is unchanged" "Put the differences in the other two files. lab reset brings the original back." cmp -s compose.yaml "$ROOT/exercises/compose-multiple-files/start/compose.yaml"
want "your machine: port 8080" "docker compose config shows the merged result." eq "$(dev '[.services.web.ports[]?.published] | join(" ")')" 8080
want "your machine: the folder is mounted" "Mount ./site at /usr/share/nginx/html in compose.override.yaml." eq "$(dev '.services.web.volumes[]?.source')" "$(pwd)/site"
want "server: port 80 and nothing else" "It has: $(prod '[.services.web.ports[]?.published] | join(" ")')" eq "$(prod '[.services.web.ports[]?.published] | join(" ")')" 80
want "server: no folder of your machine" "The mount belongs only in compose.override.yaml." eq "$(prod '.services.web.volumes // [] | length')" 0
want "server: restarts unless you stop it" "restart: unless-stopped" eq "$(prod '.services.web.restart')" unless-stopped
want "server: 128 MB of memory at most" "mem_limit: 128m" eq "$(prod '(.services.web.mem_limit // .services.web.deploy.resources.limits.memory) | tostring')" 134217728
want "both keep the shared setting" "TZ comes from compose.yaml." eq "$(dev '.services.web.environment.TZ')$(prod '.services.web.environment.TZ')" Asia/KolkataAsia/Kolkata
want "http://localhost:8080 shows your page" "docker compose up -d" page http://localhost:8080 'From my own folder'
