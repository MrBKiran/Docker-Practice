want "memory.txt names the right container" "Look at the column MEM USAGE in docker stats --no-stream" eq "$(answer memory.txt)" chair
want "cpu.txt names the right container" "Look at the column CPU % in docker stats --no-stream" eq "$(answer cpu.txt)" lamp
want "it's limited to a tenth of a processor" "docker update --cpus 0.1 lamp" eq "$(insp lamp '{{.HostConfig.NanoCpus}}')" 100000000
want "it never stopped" "Use docker update instead of a new container. lab reset gives you a new try." eq "$(insp lamp '{{.State.StartedAt}}')" "$(cat .lamp-started 2>/dev/null)"
want "answer.txt has the exit code of window" "docker events --since 2h --until 0s --filter container=window --filter event=die" eq "$(answer)" 17
