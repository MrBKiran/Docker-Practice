tags() { curl -fsS http://localhost:5000/v2/calculator/tags/list 2>/dev/null; }
broken() { # a copy of the project with one thing broken: broken <version> <file> <sed command>
  local t r; t=$(mktemp -d); cp -R . "$t/"; sed -i "$3" "$t/$2"
  (cd "$t" && timeout 100 bash ./ci.sh "$1"); r=$?; docker image rm "localhost:5000/calculator:$1"; [ $r -ne 0 ]
}
want "ci.sh runs to the end for version 1.0" "Run bash ./ci.sh 1.0 yourself to see where it stops." bash ./ci.sh 1.0
want "version 1.0 is in the registry" "The last step pushes localhost:5000/calculator:1.0" has "$(tags)" '"1\.0"'
want "no test container is left" "Remove it at the end, also when the script fails: trap ... EXIT" empty "$(docker ps -aq --filter ancestor=localhost:5000/calculator:1.0)"
want "a wrong result stops it" "I broke add() in a copy, and ci.sh still ended without an error." broken bad-code calculator.py 's/a + b/a - b/'
want "a bad Dockerfile stops it" "I added a finding for the build checks in a copy, and ci.sh still ended without an error." broken bad-dockerfile Dockerfile 's/^FROM base$/from base/'
want "a server that can't start stops it" "I broke server.py in a copy. The tests don't notice that, but trying the running container does." broken bad-server server.py 's/^HTTPServer.*/raise SystemExit(1)/'
want "none of the broken versions was pushed" "The registry has: $(tags)" lacks "$(tags)" 'bad-'
