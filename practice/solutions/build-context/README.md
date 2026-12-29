# The build context

```text file=.dockerignore
.env
*.raw
docs/*
!docs/help.txt
Dockerfile
.dockerignore
TASK.md
```

```bash
docker build -t tidy:1.0 .
docker run --rm tidy:1.0
```

You can also turn it round: leave out everything, then name what may go in. That's the safer habit, because a new file stays out until you allow it.

```text
*
!app.py
!docs/help.txt
```

**What to take away:** Docker sends the context to the builder before the first instruction runs. A good `.dockerignore` makes builds faster and keeps secrets out.
