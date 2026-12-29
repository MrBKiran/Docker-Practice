An image also carries settings: what to run, where, with which defaults, and notes about itself. Write a `Dockerfile` for `server.py` so that people can run your image without reading the code.

Start from `python:3.14-alpine`, build it as `configured:1.0`, and give it:

- the environment variable `PORT` with the default `8000` (the app reads it)
- a note that the app listens on port 8000
- the label `org.opencontainers.image.title` with the value `Configured`
- the command `python server.py`

Then start a container called `configured` in the background, and let Docker choose the port on your machine by itself. Find out which port it chose.

**Done when** the page answers on the port that Docker chose.

Docs: [EXPOSE](https://docs.docker.com/reference/dockerfile/#expose), [LABEL](https://docs.docker.com/reference/dockerfile/#label), [Published ports](https://docs.docker.com/get-started/docker-concepts/running-containers/publishing-ports/)
