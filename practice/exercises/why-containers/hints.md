## 1
A command after the image name runs inside the container: `docker run --rm <image> <command>`. With `--rm` the container is removed when it finishes.
## 2
`python -` reads a program from its input. The container only gets your input when you add `-i` (interactive).
## 3
`docker run --rm -i python:3.14-alpine python - < report.py` runs the file. Put `> report.txt` at the end to save the output.
