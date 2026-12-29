## 1
After `WORKDIR /srv/app`, a path in the image that doesn't start with `/` begins there.
## 2
`COPY public ./public` copies what is in the folder, not the folder itself, so you name the target folder.
## 3
`ADD` unpacks a local tar file, and `COPY` doesn't. `COPY --chown=<user> <from> <to>` sets the owner.
