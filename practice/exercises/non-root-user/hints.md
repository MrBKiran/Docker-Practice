## 1
On Alpine, `adduser -D -H -u 10001 app` creates a user without a password and without a home folder.
## 2
Create `/data` and give it to the user before the `USER` line: `mkdir /data && chown app /data`. After `USER`, you no longer have the rights to do that.
## 3
A new volume takes over the owner of the folder in the image. If you see "Permission denied", the volume is left over from an earlier try: remove the container and `docker volume rm careful-data`.
