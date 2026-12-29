mode() { insp "$1" '{{.State.Running}} {{.HostConfig.NetworkMode}}'; }
want "offline runs without a network" "docker run -d --name offline --network none alpine:3.25 sleep 3600" eq "$(mode offline)" "true none"
want "quiet-web runs and publishes nothing" "Start it without -p." eq "$(insp quiet-web '{{.State.Running}} {{len .HostConfig.PortBindings}}')" "true 0"
want "helper shares the network of quiet-web" "Use --network container:quiet-web" eq "$(mode helper)" "true container:$(insp quiet-web '{{.Id}}')"
want "page.html is nginx's page" "docker exec helper wget -qO- http://localhost > page.html" file_has page.html 'Welcome to nginx'
want "on-host uses the network of the machine" "Use --network host" eq "$(mode on-host)" "true host"
want "http://localhost:8090 answers" "Put --port 8090 after the image name." page http://localhost:8090 hostname
