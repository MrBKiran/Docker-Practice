## 1
The form is `HEALTHCHECK --interval=... --timeout=... --retries=... CMD <command>`. The command has to end with 0 when all is well and with 1 when it isn't.
## 2
The image has no `curl`, but Alpine has `wget`: `wget -qO /dev/null http://127.0.0.1:8000/health || exit 1`
## 3
`docker inspect -f '{{json .State.Health}}' guarded | jq` shows the last results of the check, with their output.
