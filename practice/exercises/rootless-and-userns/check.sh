r() { docker exec remapped "$@" 2>/dev/null; }
want "the engine remapped is running" "docker logs remapped says why, if it stopped." running remapped
want "it shifts user numbers" "Start it with --userns-remap=default after the image name." has "$(r docker info -f '{{.SecurityOptions}}')" 'name=userns'
want "inner runs in that engine" "docker exec remapped docker run -d --name inner alpine:3.25 sleep 3600" eq "$(r docker inspect -f '{{.State.Running}}' inner)" true
want "inside, it's root" "Start inner without --user." eq "$(r docker exec inner id -u)" 0
want "answer.txt has the number outside" "It isn't 0. Look at the owner of /proc/<pid> in remapped." eq "$(answer)" "$(r stat -c %u "/proc/$(r docker inspect -f '{{.State.Pid}}' inner)")"
