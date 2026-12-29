# Publishing a port

```bash
docker run -d --name site -p 8080:80 nginx:alpine
docker run -d --name whoami -p 8081:80 traefik/whoami
```

```bash
docker ps --format '{{.Names}}: {{.Ports}}'
sleep 1
curl -s localhost:8080 | head -4
curl -s localhost:8081 | head -4
```

**What to take away:** read `-p 8080:80` from outside to inside. You can't add a port to a container that already exists. You remove it and start a new one, which is fine, because containers are meant to be replaced.
