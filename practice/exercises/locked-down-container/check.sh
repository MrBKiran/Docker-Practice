h() { insp fortress "{{$1}}"; }
want "fortress is running" "docker logs fortress says why, if it stopped." running fortress
want "the page works" "docker logs fortress. It has to be able to write to /tmp." page http://localhost:8080 'gate is open'
want "only your own machine can reach it" "-p 127.0.0.1:8080:8000" eq "$(insp fortress '{{range (index .HostConfig.PortBindings "8000/tcp")}}{{.HostIp}}:{{.HostPort}}{{end}}')" 127.0.0.1:8080
want "it runs as 10001:10001" "--user 10001:10001" eq "$(docker exec fortress sh -c 'echo $(id -u):$(id -g)' 2>/dev/null)" 10001:10001
want "the file system is read-only" "--read-only" eq "$(h .HostConfig.ReadonlyRootfs)" true
want "/tmp is in memory" "--tmpfs /tmp" eq "$(docker exec fortress stat -f -c %T /tmp 2>/dev/null)" tmpfs
want "it has no capabilities" "--cap-drop ALL, and no --cap-add" eq "$(insp fortress '{{json .HostConfig.CapDrop}} {{len .HostConfig.CapAdd}}' | tr '[:lower:]' '[:upper:]')" '["ALL"] 0'
want "it can't gain rights" "--security-opt no-new-privileges" has "$(insp fortress '{{json .HostConfig.SecurityOpt}}')" 'no-new-privileges(["]|[:=]true)'
want "128 MB of memory at most" "--memory 128m" eq "$(h .HostConfig.Memory)" 134217728
want "50 processes at most" "--pids-limit 50" eq "$(h .HostConfig.PidsLimit)" 50
