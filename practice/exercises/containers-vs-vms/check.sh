want "guest is running" "Start it with docker run -d --name guest ..." running guest
want "kernel.txt has the kernel that guest sees" "Save the output of uname -r, run inside guest, as kernel.txt." \
  eq "$(answer kernel.txt)" "$(docker exec guest uname -r 2>/dev/null | tr '[:upper:]' '[:lower:]')"
want "answer.txt has the process number on the machine" "It's under PID in docker top guest, not 1." \
  eq "$(answer)" "$(insp guest '{{.State.Pid}}')"
