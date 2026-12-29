# tmpfs and image mounts

```bash
docker run -d --name workbench \
  --mount type=tmpfs,target=/scratch,tmpfs-size=16m \
  --mount type=image,source=nginx:alpine,target=/nginx \
  alpine:3.25 sleep 3600
```

```bash
docker exec workbench sh -c 'echo "gone when the container stops" > /scratch/note'
docker exec workbench df -h /scratch
docker exec workbench cat /nginx/usr/share/nginx/html/index.html > page.html
```

**What to take away:** use `tmpfs` for temporary files and for secrets that must not reach the disk. An image mount lends tools or data to a container without copying them into its own image.
