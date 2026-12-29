Two more kinds of mount: memory that never touches the disk, and the files of another image.

Start one container called `workbench` in the background, from `alpine:3.25`, that runs `sleep 3600` and has:

1. a `tmpfs` mount at `/scratch`, no bigger than 16 MB
2. the files of the image `nginx:alpine`, mounted at `/nginx`

Then try these inside it:

- write a small file to `/scratch`
- copy nginx's home page out of the image: save `/nginx/usr/share/nginx/html/index.html` as `page.html` on your side

**Done when** both mounts are there and `page.html` holds nginx's page.

Docs: [tmpfs mounts](https://docs.docker.com/engine/storage/tmpfs/), [Image mounts](https://docs.docker.com/engine/storage/image-mounts/)
