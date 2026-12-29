This app installs its packages again every time you change a line of code. Make rebuilds fast.

1. Build it: `docker build -t fast-app:1.0 .` Then change something in `app.py`, build again, and see that `pip install` runs again.
2. Change the `Dockerfile` so that `pip install` only runs again when `requirements.txt` changes.
3. Build `fast-app:1.0` once more and run it in the background as `fast-app`, with port 8000 of the container on 8080.

**Done when** a change in `app.py` rebuilds without installing packages, and the page still answers.

Docs: [Optimize cache usage in builds](https://docs.docker.com/build/cache/optimize/)
