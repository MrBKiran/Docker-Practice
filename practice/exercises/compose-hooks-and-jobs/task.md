The page is empty until somebody prepares it. Let Compose do that before the web server starts, each time the service is made.

1. Add an init container to `web`: a `pre_start` step that uses the image `alpine:3.25` and writes `Prepared before the start` into `/usr/share/nginx/html/index.html`. The step shares the volume with the service.
2. Add a `post_start` hook to `web` that runs inside the running container and creates the file `/tmp/started`.
3. Add a one-time job as a service called `count-pages`, in the profile `jobs`. It mounts the same volume at `/pages` and prints how many files are in it with `sh -c 'ls /pages | wc -l'`. Run it with `docker compose run --rm count-pages` and save the number in `answer.txt`.

**Done when** the page shows the text and the job gave you a number.

Docs: [Init containers](https://docs.docker.com/compose/how-tos/init-containers/), [Lifecycle hooks](https://docs.docker.com/compose/how-tos/lifecycle/)
