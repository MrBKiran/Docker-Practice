# static-site

A web page and nothing else. To see it:

```
docker run -d --name my-site -p 8080:80 -v "$(pwd)/site:/usr/share/nginx/html:ro" nginx:alpine
```

Things to try:

- Put the page into an image of its own, so that it runs without this folder.
- Serve two versions of it on two ports.
- Add your own nginx config, for example a page for errors.
