far() { docker --context lab-remote "$@" 2>/dev/null; }
want "the context lab-remote exists" "docker context create lab-remote --docker ..." docker context inspect lab-remote
want "it reaches the remote engine" "docker --context lab-remote info says what is wrong." eq "$(far info -f '{{.ID}}')" "$(docker exec remote-engine docker info -f '{{.ID}}' 2>/dev/null)"
want "over-there runs on the remote engine" "docker --context lab-remote run -d --name over-there alpine:3.25 sleep 3600" eq "$(far inspect -f '{{.State.Running}}' over-there)" true
want "over-there doesn't run on your own engine" "Remove it here with docker rm -f over-there" gone over-there
want "your own engine is still the normal one" "docker context use default" eq "$(docker context show)" default
