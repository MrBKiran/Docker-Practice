P=compose-hooks-and-jobs
cfg() { docker compose --profile jobs config --format json 2>/dev/null | jq -r "$1"; }
want "compose.yaml is valid" "docker compose config says what is wrong. pre_start needs Compose 5.3 or newer: docker compose version" docker compose config -q
want "web has a pre_start step" "Add pre_start: below web." atleast "$(cfg '.services.web.pre_start // [] | length' | grep . || echo 0)" 1
want "web is running" "docker compose up -d. If the step fails, web doesn't start." svc_running $P web
want "the page was prepared" "The step should write to /usr/share/nginx/html/index.html in the shared volume." page http://localhost:8080 'Prepared before the start'
want "the post_start hook ran" "It should create /tmp/started inside web." docker compose exec -T web test -e /tmp/started
want "count-pages only runs when you ask" "Put it in the profile jobs." eq "$(cfg '.services["count-pages"].profiles[0]')" jobs
want "answer.txt has the number of files" "docker compose run --rm count-pages" eq "$(answer)" "$(docker compose exec -T web sh -c 'ls /usr/share/nginx/html | wc -l' 2>/dev/null | tr -d ' \r')"
