h() { insp "$1" "{{.HostConfig.$2}}"; }
dead() { local i; for i in $(seq 20); do [ "$(insp hungry '{{.State.Status}}')" = exited ] && return; sleep 1; done; return 1; }
want "hungry may use 64 MB, swap included" "--memory 64m --memory-swap 64m" eq "$(h hungry Memory) $(h hungry MemorySwap)" "67108864 67108864"
want "hungry has ended" "Its command should be tail /dev/zero" dead
want "the memory limit ended it" "docker inspect hungry should show OOMKilled: true" eq "$(insp hungry '{{.State.OOMKilled}} {{.State.ExitCode}}')" "true 137"
want "polite is running" "docker run -d --name polite ... nginx:alpine" running polite
want "polite has 128 MB of memory at most" "--memory 128m" eq "$(h polite Memory)" 134217728
want "polite has half a processor" "--cpus 0.5" eq "$(h polite NanoCpus)" 500000000
want "polite has 100 processes at most" "--pids-limit 100" eq "$(h polite PidsLimit)" 100
want "answer.txt has the limit from docker stats" "It's the second number under MEM USAGE / LIMIT." eq "$(answer)" 128mib
