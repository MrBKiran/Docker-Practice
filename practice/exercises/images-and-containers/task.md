An image is the template, and a container is a running copy with its own changes. Start three from one template and change only one.

1. Start three containers in the background from `nginx:alpine`, called `page-1`, `page-2` and `page-3`.
2. In `page-2` only, replace the web page `/usr/share/nginx/html/index.html` with a line that says `I am different`.
3. Look at the page in all three and see who changed.

**Done when** `page-2` shows your line and the other two still show the original.

Docs: [What is an image?](https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-an-image/)
