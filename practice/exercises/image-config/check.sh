c() { image_cfg configured:1.0 "$1"; }
want "the image configured:1.0 exists" "docker build -t configured:1.0 ." image configured:1.0
want "PORT is 8000 by default" "Use ENV." has "$(c '{{json .Config.Env}}')" '"PORT=8000"'
want "port 8000 is noted" "Use EXPOSE." has "$(c '{{json .Config.ExposedPorts}}')" '"8000/tcp"'
want "the title label is there" "LABEL org.opencontainers.image.title=Configured" eq "$(c '{{index .Config.Labels "org.opencontainers.image.title"}}')" Configured
want "the container configured is running" "docker run -d --name configured -P configured:1.0" running configured
want "Docker chose the port" "Use -P instead of -p, so that Docker picks one." eq "$(insp configured '{{.HostConfig.PublishAllPorts}}')" true
want "the page answers there" "docker port configured shows the address." page "http://localhost:$(port_of configured 8000)" 'port 8000'
