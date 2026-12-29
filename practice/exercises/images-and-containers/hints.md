## 1
`docker run -d --name page-1 nginx:alpine` starts the first one. nginx keeps running, so the container does too.
## 2
`docker exec page-2 sh -c '<command>'` runs a shell command in the container. You need `sh -c` when the command holds a `>`.
## 3
`docker exec page-1 cat /usr/share/nginx/html/index.html` shows a page.
