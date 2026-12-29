## 1
`docker context create <name> --docker "host=tcp://localhost:2376,ca=certs/ca.pem,cert=certs/cert.pem,key=certs/key.pem"`
## 2
`docker --context lab-remote <command>` uses a context for one command.
## 3
`docker context use` switches for good. If you did that, `docker context use default` brings you back.
