## 1
One `docker run --rm` can mount two things: the volume at `/data` and the folder `"$(pwd)"` at `/backup`.
## 2
`tar -czf /backup/backup.tar.gz -C /data .` packs what is in `/data`, without the folder name itself.
## 3
To restore, mount the new volume at `/data` and run `tar -xzf /backup/backup.tar.gz -C /data`.
