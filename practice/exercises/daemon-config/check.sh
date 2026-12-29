b() { docker exec engine-b docker "$@" 2>/dev/null; }
want "daemon.json is valid" "Test it with dockerd --validate, as in step 1." docker run --rm --entrypoint dockerd -v "$(pwd)/daemon.json:/etc/docker/daemon.json:ro" docker:29-dind --validate
want "engine-b is running" "docker logs engine-b says why, if it stopped." running engine-b
want "it uses your file" "Mount daemon.json at /etc/docker/daemon.json." has "$(insp engine-b '{{range .Mounts}}{{.Destination}} {{end}}')" '/etc/docker/daemon.json'
want "it keeps logs with the driver local" "It uses: $(b info -f '{{.LoggingDriver}}'). The daemon reads the file when it starts, so start a new one after a change." eq "$(b info -f '{{.LoggingDriver}}')" local
want "it has the label environment=lab" "\"labels\": [\"environment=lab\"]" has "$(b info -f '{{.Labels}}')" 'environment=lab'
want "the network probe has an address from your range" "docker exec engine-b docker network create probe" has "$(b network inspect -f '{{range .IPAM.Config}}{{.Subnet}}{{end}}' probe)" '^10\.200\.[0-9]+\.0/24$'
