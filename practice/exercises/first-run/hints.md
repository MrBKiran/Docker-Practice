## 1
`docker run --name <name> <image>` gives the container a name. Without it, Docker makes one up.
## 2
Everything after the image name is the command to run inside: `docker run --name greeter alpine:3.25 echo ...`
## 3
If you see "The container name is already in use", an earlier try is still there. Remove it with `docker rm <name>`.
