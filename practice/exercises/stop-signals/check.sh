stop_test() {
  docker rm -f saver-check; docker run -d --name saver-check saver:1.0 || return 1
  sleep 2; local t=$SECONDS; docker stop saver-check; took=$((SECONDS - t))
}
took=99
want "the image saver:1.0 exists" "docker build -t saver:1.0 ." image saver:1.0
want "a container from it starts" "docker logs saver-check shows what went wrong." stop_test
want "it stops in under 5 seconds" "It took $took seconds, so the app didn't get the signal. Which process is number 1?" atmost "$took" 5
want "it says that it saved" "The app prints this when it gets SIGTERM." has "$(docker logs saver-check 2>&1)" 'Work saved'
want "it exits with code 0" "137 means that it was killed." eq "$(insp saver-check '{{.State.ExitCode}}')" 0
docker rm -f saver-check >/dev/null 2>&1
