# Contexts and remote hosts

```bash
docker context create lab-remote \
  --docker "host=tcp://localhost:2376,ca=certs/ca.pem,cert=certs/cert.pem,key=certs/key.pem"
docker --context lab-remote run -d --name over-there alpine:3.25 sleep 3600
docker --context lab-remote ps
docker ps --filter name=over-there
docker context ls
```

**What to take away:** for a real server, SSH is easier, because it needs no certificates and no open Docker port: `docker context create prod --docker "host=ssh://you@server"`. Never open the Docker port to a network without certificates. Whoever reaches it owns the machine.
