There is a small web app in this folder, and no `Dockerfile`. Write one.

- Start from `python:3.14-alpine`.
- Put `server.py` into the folder `/app` in the image.
- When a container starts, it runs `python server.py` in that folder.

Build it as `hello-page:1.0`. Then run it in the background as `hello-page`, with port 8000 of the container on port 8080 of your machine.

**Done when** `curl localhost:8080` answers.

Docs: [Writing a Dockerfile](https://docs.docker.com/get-started/docker-concepts/building-images/writing-a-dockerfile/), [Dockerfile reference](https://docs.docker.com/reference/dockerfile/)
