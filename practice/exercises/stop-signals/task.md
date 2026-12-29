`docker stop` first asks a container to stop (the signal `SIGTERM`), and after 10 seconds it kills it. The app in this folder saves its work when it's asked, but it never hears the question.

1. Build the image as it is: `docker build -t saver:1.0 .`
2. Run it as `saver` in the background, wait a few seconds, then time the stop: `time docker stop saver`. Look at `docker logs saver`. It never said that it saved.
3. Fix the `Dockerfile` so that the app itself is process number 1 and gets the signal. Don't change `app.py`.
4. Build `saver:1.0` again and try once more.

**Done when** a container from `saver:1.0` stops in under 5 seconds, says that it saved, and exits with code 0.

Docs: [CMD, shell and exec form](https://docs.docker.com/reference/dockerfile/#shell-and-exec-form), [docker stop](https://docs.docker.com/reference/cli/docker/container/stop/)
