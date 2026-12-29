## 1
`docker compose ps -a` shows every service with its state and exit code. Take the one furthest from the visitor first: `db`, then `api`, then `web`. Read its log before you change anything.
## 2
For `api`: which files does the code import, and are they in the image? Under which name and on which network does it look for the database? Which port does its health check ask, and which port does the app use?
## 3
Exit code 137 on `worker` isn't a mistake in its code. `docker inspect -f '{{.State.OOMKilled}}'` tells you more. And for `web`: on which port does nginx listen inside the container?
