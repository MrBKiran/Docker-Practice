d() { insp "$1" '{{.State.Running}} {{.HostConfig.LogConfig.Type}}'; }
want "chatty runs with json-file" "--log-driver json-file" eq "$(d chatty)" "true json-file"
want "its files are 1 MB at most, and 3 at most" "--log-opt max-size=1m --log-opt max-file=3" eq "$(insp chatty '{{index .HostConfig.LogConfig.Config "max-size"}} {{index .HostConfig.LogConfig.Config "max-file"}}')" "1m 3"
want "docker logs chatty still works" "It should print the time every second." filled "$(docker logs --tail 1 chatty 2>/dev/null)"
want "compact runs with local" "--log-driver local" eq "$(d compact)" "true local"
want "silent-one keeps nothing" "--log-driver none" eq "$(d silent-one)" "true none"
want "error.txt has the message" "docker logs silent-one 2> error.txt" file_has error.txt 'logging driver does not support reading'
