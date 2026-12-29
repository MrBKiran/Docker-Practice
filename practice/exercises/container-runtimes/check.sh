shim() { docker run --rm --pid=host alpine:3.25 sh -c 'p=$(awk "/^PPid/ {print \$2}" /proc/'"$1"'/status); basename "$(tr "\0" "\n" < /proc/$p/cmdline | head -1)"' 2>/dev/null; }
want "traced is running" "docker run -d --name traced alpine:3.25 sleep 4321" running traced
want "answer.txt names the parent process" "It's the program whose pid is the ppid of sleep 4321." eq "$(answer)" "$(shim "$(insp traced '{{.State.Pid}}')")"
want "runtime.txt names the runtime" "docker inspect -f '{{.HostConfig.Runtime}}' traced" eq "$(answer runtime.txt)" "$(insp traced '{{.HostConfig.Runtime}}')"
