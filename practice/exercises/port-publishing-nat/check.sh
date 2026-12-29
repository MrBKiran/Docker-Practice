bind() { insp "$1" '{{range (index .HostConfig.PortBindings "80/tcp")}}{{.HostIp}}:{{.HostPort}} {{end}}'; }
want "panel is running on the network office" "docker run -d --name panel --network office ..." on_network panel office
want "panel is only published on 127.0.0.1" "docker port panel says: $(docker port panel 2>/dev/null | tr '\n' ' ')" eq "$(bind panel)" "127.0.0.1:8081 "
want "you can still open http://127.0.0.1:8081" "docker logs panel" page http://127.0.0.1:8081 hostname
want "front-page is open on port 8080" "docker run -d --name front-page --network office -p 8080:80 nginx:alpine" page http://localhost:8080 nginx
want "front-page is on the network office" "Start it with --network office" on_network front-page office
want "panel.txt holds the panel's answer" "docker exec front-page wget -qO- http://panel > panel.txt" file_has panel.txt '^Host: panel'
