## 1
You can use `--mount` more than once. For memory: `type=tmpfs,target=/scratch,tmpfs-size=16m`.
## 2
For an image: `type=image,source=nginx:alpine,target=/nginx`.
## 3
`docker exec workbench cat <path> > page.html` saves a file on your side.
