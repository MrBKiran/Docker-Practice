## 1
`--mount type=bind,source="$(pwd)/site",target=<path>` mounts a folder. The source has to be a full path.
## 2
Add `,readonly` to the end of the `--mount` value. With the short form `-v`, add `:ro`.
## 3
If you get "403 Forbidden", the container sees an empty folder. Check the source path with `docker inspect live-site`.
