A container brings its own files and programs along, so your machine doesn't need them installed. See that for yourself with two things your machine may not have.

1. Run the command `cat /etc/alpine-release` in a container from the image `alpine:3.25`. Write the version it prints into `answer.txt`.
2. `report.py` in this folder needs Python 3.14. Run it with the image `python:3.14-alpine`, without installing Python, and save what it prints as `report.txt`.

**Done when** `answer.txt` holds the Alpine version and `report.txt` holds the report.

Docs: [What is a container?](https://docs.docker.com/learn/content/what-is-a-container/)
