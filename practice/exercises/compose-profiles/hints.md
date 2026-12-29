## 1
`profiles:` below a service is a list of names. A service without it always starts.
## 2
`docker compose --profile <name> up -d` starts the normal services and those of that profile. The option stands before `up`.
