## 1
`--mount type=volume,source=notes-data,target=/var/lib/postgresql` mounts it. The short form is `-v notes-data:/var/lib/postgresql`. Docker makes the volume if it isn't there.
## 2
The first start takes a few seconds. `docker logs notes-db` says "ready to accept connections" when it's time.
## 3
`docker rm -f notes-db` stops and removes in one step. It leaves a volume that has a name alone.
