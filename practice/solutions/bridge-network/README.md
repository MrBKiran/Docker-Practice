# The bridge network

```bash
docker network create --subnet 10.77.0.0/24 lab-net
docker run -d --name fixed --network lab-net --ip 10.77.0.50 traefik/whoami
docker run -d --name visitor --network lab-net alpine:3.25 sleep 3600
sleep 1
docker exec visitor wget -qO- http://10.77.0.50 > page.txt
docker network inspect -f '{{range .Containers}}{{.Name}} {{.IPv4Address}}{{println}}{{end}}' lab-net
```

**What to take away:** you rarely need fixed addresses, because containers find each other by name, which is the next lesson. Choosing the subnet does help when Docker's own choice clashes with your office network or a VPN.
