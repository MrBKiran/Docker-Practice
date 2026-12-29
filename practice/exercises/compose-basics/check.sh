P=compose-basics
count() { curl -fsS -m 5 http://localhost:8080 2>/dev/null | grep -oE '[0-9]+'; }
want "compose.yaml is valid" "docker compose config says what is wrong." docker compose config -q
want "the services are called web and cache" "docker compose config --services lists them." eq "$(docker compose config --services 2>/dev/null | sort | tr '\n' ' ')" "cache web "
want "web is running" "docker compose up -d, then docker compose ps -a" svc_running $P web
want "cache is running" "docker compose up -d, then docker compose ps -a" svc_running $P cache
want "http://localhost:8080 counts visits" "docker compose logs web says what is wrong." page http://localhost:8080 'opened [0-9]+ times'
a=$(count); b=$(count)
want "the number goes up" "It should grow by one with each visit." atleast "${b:-0}" "$((${a:-0} + 1))"
