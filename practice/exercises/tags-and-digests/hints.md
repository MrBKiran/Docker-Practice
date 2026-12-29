## 1
`docker image tag <existing name> <new name>` adds a name. It copies nothing.
## 2
`docker image ls --digests alpine` has a column with the digest.
## 3
`docker inspect -f '{{index .RepoDigests 0}}' alpine:3.25` prints the name with the digest, ready to paste after `docker run`.
