## 1
You need four instructions: `FROM`, `WORKDIR`, `COPY` and `CMD`. The file is called `Dockerfile`, with no ending.
## 2
`docker build -t <name>:<tag> .` builds the image. The dot at the end is the folder with your files.
## 3
`CMD ["python", "server.py"]` is the last line. Each word is its own item in the list.
