# Why containers exist

The image carries a whole Alpine Linux, so its version comes from the image and not from your machine:

```bash
docker run --rm alpine:3.25 cat /etc/alpine-release > answer.txt
```

`-i` connects your input to the container, so Python can read the file from it:

```bash
docker run --rm -i python:3.14-alpine python - < report.py > report.txt
cat report.txt
```

**What to take away:** you ran two different systems and a Python version you never installed. Nothing was left behind, because `--rm` removed both containers.
