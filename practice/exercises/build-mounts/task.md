When `requirements.txt` changes, Docker runs `pip install` again and downloads every package from the start. A cache mount keeps the downloads between builds, without putting them into the image.

Change the `Dockerfile` so that:

- `pip` keeps its cache in a cache mount at `/root/.cache/pip`, and is allowed to use it
- `requirements.txt` is only lent to that step with a bind mount, instead of being copied into the image

Build it as `cached-app:1.0`. Then add the line `itsdangerous` to `requirements.txt`, build again, and look for `Using cached` in the output of `docker build --progress=plain`.

**Done when** a changed package list downloads only what is new, and the image holds neither the cache nor `requirements.txt`.

Docs: [Use cache mounts](https://docs.docker.com/build/cache/optimize/#use-cache-mounts), [RUN --mount](https://docs.docker.com/reference/dockerfile/#run---mount)
