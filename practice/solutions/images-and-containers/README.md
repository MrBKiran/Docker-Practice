# One image, many containers

```bash
docker run -d --name page-1 nginx:alpine
docker run -d --name page-2 nginx:alpine
docker run -d --name page-3 nginx:alpine
docker exec page-2 sh -c 'echo "I am different" > /usr/share/nginx/html/index.html'
```

```bash
for n in 1 2 3; do docker exec page-$n head -c 60 /usr/share/nginx/html/index.html; echo; done
```

**What to take away:** the change went into the thin writable layer that belongs to `page-2`. The image didn't change, so a fourth container would start with the original page again.
