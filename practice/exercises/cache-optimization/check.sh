rebuild() {
  local t n; t=$(mktemp -d); cp -R . "$t/"
  docker build -q -t fast-app:check "$t" || return 1
  echo "# changed $RANDOM$RANDOM" >>"$t/app.py"
  docker build --progress=plain -t fast-app:check "$t" >"$t/log" 2>&1 || return 1
  n=$(grep -m1 -oE '^#[0-9]+ \[[^]]*\] RUN.*pip' "$t/log" | cut -d' ' -f1)
  [ -n "$n" ] && grep -q "^$n CACHED" "$t/log"
}
want "the image fast-app:1.0 exists" "docker build -t fast-app:1.0 ." image fast-app:1.0
want "a change in app.py doesn't install the packages again" "I changed app.py in a copy of your folder and pip install ran again. What is copied before it?" rebuild
want "the container fast-app is running" "docker run -d --name fast-app -p 8080:8000 fast-app:1.0" running fast-app
want "http://localhost:8080 answers" "docker logs fast-app" page http://localhost:8080 'Built fast'
docker image rm fast-app:check >/dev/null 2>&1
