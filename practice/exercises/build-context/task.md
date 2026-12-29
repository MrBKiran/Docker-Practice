`COPY . .` takes everything in the folder, including things that should never leave your machine. Keep the `Dockerfile` as it is, and decide with a `.dockerignore` file what the build gets to see.

Into the image: `app.py` and `docs/help.txt`.
Not into the image: `.env`, `recording.raw`, everything else in `docs/`, `Dockerfile`, `.dockerignore` and `TASK.md`.

1. Build it once as it is and look inside: `docker build -t tidy:1.0 .` and `docker run --rm tidy:1.0`.
2. Write the `.dockerignore` file, build `tidy:1.0` again and look again.

**Done when** the image holds only those two files.

Docs: [.dockerignore files](https://docs.docker.com/build/concepts/context/#dockerignore-files)
