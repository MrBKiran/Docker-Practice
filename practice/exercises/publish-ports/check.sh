want "site is running" "docker run -d --name site ... nginx:alpine" running site
want "site is published on 8080" "docker ps shows the ports. You want 8080->80. Remove the container and start it with -p." eq "$(port_of site 80)" 8080
want "whoami is published on 8081" "It listens on port 80 inside too." eq "$(port_of whoami 80)" 8081
want "http://localhost:8080 shows the nginx page" "docker logs site may say why not." page http://localhost:8080 nginx
want "http://localhost:8081 answers" "docker logs whoami may say why not." page http://localhost:8081 hostname
