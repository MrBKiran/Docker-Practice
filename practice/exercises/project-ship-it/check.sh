s() { docker service inspect -f "$1" ship_api 2>/dev/null; }
one() { docker ps -q --filter label=com.docker.swarm.service.name=ship_api --filter health=healthy | head -1; }
says() { docker exec "$(one)" wget -qO- http://127.0.0.1:8000/ 2>/dev/null; }
runs() { local i; for i in $(seq 60); do [ "$(docker service ps ship_api --filter desired-state=running --format '{{.Image}} {{.CurrentState}}' 2>/dev/null | grep -c "ship:$1 Running")" = 3 ] && [ "$(docker service ps ship_api --filter desired-state=running -q | wc -l)" = 3 ] && return; sleep 1; done; return 1; }
bad() { # bad <version> <sed command>   deploys a copy of the project with one thing broken in server.py
  local t r; t=$(mktemp -d); cp -R . "$t/"; sed -i "$2" "$t/app/server.py"
  (cd "$t" && timeout 150 bash deploy.sh "$1"); r=$?; [ $r -ne 0 ]
}
want "deploy.sh, stack.yaml and app/Dockerfile exist" "Those are the three things to make." eq "$(ls deploy.sh stack.yaml app/Dockerfile 2>/dev/null | wc -l)" 3
want "deploy.sh deploys version 1.0" "Run bash deploy.sh 1.0 yourself to see where it stops." bash deploy.sh 1.0
want "3 copies of 1.0 are running" "docker service ps ship_api" runs 1.0
want "deploy.sh deploys version 1.1" "Run bash deploy.sh 1.1 yourself to see where it stops." bash deploy.sh 1.1
want "3 copies of 1.1 are running" "docker service ps ship_api" runs 1.1
want "it knows its version and its key" "It says: $(says). APP_VERSION comes from the build argument, and the key from the secret." has "$(says)" 'version 1\.1, signed [0-9a-f]{8}'
want "it doesn't run as root" "USER in app/Dockerfile" differ "$(docker exec "$(one)" id -u 2>/dev/null)" 0
want "the tests aren't in the image" "Copy test_server.py only in the stage test." not docker exec "$(one)" sh -c 'find / -name test_server.py -not -path "/proc/*" 2>/dev/null | grep -q .'
want "it has a memory limit" "deploy: resources: limits: memory:" atleast "$(s '{{with .Spec.TaskTemplate.Resources.Limits}}{{.MemoryBytes}}{{end}}' | grep . || echo 0)" 1
want "an update starts the new copy first and can go back" "update_config: order: start-first, failure_action: rollback" eq "$(s '{{with .Spec.UpdateConfig}}{{.Order}} {{.FailureAction}}{{end}}')" "start-first rollback"
want "failed tests stop deploy.sh" "I broke answer() in a copy, and deploy.sh still ended without an error." bad 2.0-broken 's/signed/signed key/'
want "a version that can't start stops deploy.sh" "I deployed a copy whose server crashes, and deploy.sh still ended without an error." bad 2.0-broken 's/^    server.serve_forever()/    raise SystemExit(1)/'
want "after that, 3 copies of 1.1 are still running" "The stack should have gone back by itself. docker service ps ship_api" runs 1.1
