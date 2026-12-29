want "lab-net has the subnet 10.77.0.0/24" "docker network create --subnet 10.77.0.0/24 lab-net" \
  eq "$(docker network inspect -f '{{.Driver}} {{range .IPAM.Config}}{{.Subnet}}{{end}}' lab-net 2>/dev/null)" "bridge 10.77.0.0/24"
want "fixed has the address 10.77.0.50" "Start it with --network lab-net --ip 10.77.0.50" eq "$(insp fixed '{{.State.Running}} {{with index .NetworkSettings.Networks "lab-net"}}{{.IPAddress}}{{end}}')" "true 10.77.0.50"
want "visitor is on lab-net" "docker run -d --name visitor --network lab-net alpine:3.25 sleep 3600" on_network visitor lab-net
want "page.txt holds the answer of fixed" "docker exec visitor wget -qO- http://10.77.0.50 > page.txt" file_has page.txt '^IP: 10\.77\.0\.50'
