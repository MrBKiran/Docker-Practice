## 1
The `FROM` line becomes `FROM <name>:<tag>@sha256:<64 letters and digits>`.
## 2
`docker buildx imagetools inspect python:3.14-alpine` asks the registry. The digest you want is on the line that starts with `Digest:` at the top.
## 3
`docker image ls` shows both sizes side by side.
