want "controller is running from docker:29-cli" "docker run -d --name controller ... docker:29-cli sleep 3600" eq "$(insp controller '{{.State.Running}} {{.Config.Image}}')" "true docker:29-cli"
want "it has the socket" "-v /var/run/docker.sock:/var/run/docker.sock" has "$(insp controller '{{range .Mounts}}{{.Destination}} {{end}}')" 'docker\.sock'
want "made-from-inside is running" "docker exec controller docker run -d --name made-from-inside alpine:3.25 sleep 3600" running made-from-inside
want "host.txt holds the machine's name" "If it holds the name of controller, you read the container's own file." \
  eq "$(answer host.txt)" "$(docker run --rm -v /etc/hostname:/m:ro alpine:3.25 cat /m | tr -d ' \r\n' | tr '[:upper:]' '[:lower:]')"
