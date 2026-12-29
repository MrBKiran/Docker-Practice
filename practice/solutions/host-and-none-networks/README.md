# Host, none and shared networking

```bash
docker run -d --name offline --network none alpine:3.25 sleep 3600
docker exec offline ip addr
```

```bash
docker run -d --name quiet-web nginx:alpine
docker run -d --name helper --network container:quiet-web alpine:3.25 sleep 3600
sleep 1
docker exec helper wget -qO- http://localhost > page.html
```

```bash
docker run -d --name on-host --network host traefik/whoami --port 8090
sleep 1
curl -s localhost:8090 | head -2
```

**What to take away:** `none` suits jobs that must not talk to anybody. `container:` is how you bring debugging tools to a container that has none, and how helpers sit beside an app. `host` gives up the separation, so use it only when you need it.
