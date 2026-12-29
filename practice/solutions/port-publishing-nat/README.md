# Ports, NAT and the firewall

```bash
docker port panel
docker rm -f panel
docker run -d --name panel --network office -p 127.0.0.1:8081:80 traefik/whoami
docker run -d --name front-page --network office -p 8080:80 nginx:alpine
docker port panel
```

```bash
sleep 1
docker exec front-page wget -qO- http://panel > panel.txt
```

**What to take away:** on Linux, Docker writes its own firewall rules for published ports, and they come before rules made with tools such as `ufw`. A port that you publish on every address can be open even though your firewall seems to block it. Publish on `127.0.0.1`, or not at all, when only you or other containers need it.
