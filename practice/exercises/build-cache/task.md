Docker reuses a step when nothing before it has changed. This `Dockerfile` writes a random stamp into the image, so you can see whether a step really ran again: a new stamp means it did.

Look at an image's stamp and message with `docker run --rm cache:1`.

1. Build `cache:1`. Change the text in `message.txt` and build `cache:2`. The stamp is different, because the step before it changed.
2. Change the **order** in the `Dockerfile` so that a new message no longer leads to a new stamp. Build `cache:3`.
3. Change `message.txt` again and build `cache:4`. Same stamp as `cache:3`, new message.
4. Build `cache:5` from the same files, but tell Docker not to use its cache. The stamp is new again.

**Done when** the five images show exactly that.

Docs: [Docker build cache](https://docs.docker.com/build/cache/)
