Write a `Dockerfile` that puts each file in its place. Start from `python:3.14-alpine` and build the image as `placed:1.0`.

| from this folder | in the image |
|---|---|
| `src/server.py` | `/srv/app/server.py` |
| everything in `public/` | `/srv/app/public/` |
| the contents of `theme.tar.gz`, unpacked | `/srv/app/theme/` |

- `/srv/app` is the working folder, so a shell in the container starts there.
- All files in `/srv/app/public` belong to the user `nobody`.
- The container runs `python server.py`.

**Done when** every file is where the table says. You don't need to start it.

Docs: [WORKDIR](https://docs.docker.com/reference/dockerfile/#workdir), [COPY](https://docs.docker.com/reference/dockerfile/#copy), [ADD](https://docs.docker.com/reference/dockerfile/#add)
