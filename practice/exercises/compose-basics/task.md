Until now you typed long `docker run` commands. Compose keeps all of it in one file. This app counts visits: a web page (built from this folder) and a Redis database that remembers the number.

Write a file called `compose.yaml` with two services:

- `web`: built from this folder, with port 8000 of the container on port 8080
- `cache`: the image `redis:8-alpine`

The app looks for Redis at the name `cache`. Start everything in the background with one command, then open `http://localhost:8080` a few times.

**Done when** both services run and the number goes up.

Docs: [How Compose works](https://docs.docker.com/compose/intro/compose-application-model/), [Compose quickstart](https://docs.docker.com/compose/gettingstarted/)
