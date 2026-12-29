sid=$(insp silent '{{.Id}}')
want "detective is running" "docker run -d --name detective ... alpine:3.25 sleep 3600" running detective
want "it shares the process list of silent" "--pid container:silent" eq "$(insp detective '{{.HostConfig.PidMode}}')" "container:$sid"
want "it shares the network of silent" "--network container:silent" eq "$(insp detective '{{.HostConfig.NetworkMode}}')" "container:$sid"
want "answer.txt has the port" "docker exec detective netstat -tln" eq "$(answer)" 9417
want "files.txt lists the files of silent" "The program itself is called whoami. Look in /proc/1/root/, not in /." eq "$(grep -cx whoami files.txt 2>/dev/null)$(grep -cx home files.txt 2>/dev/null)" 10
want "silent never stopped" "lab reset gives you a new one." eq "$(insp silent '{{.State.StartedAt}}')" "$(cat .silent-started 2>/dev/null)"
