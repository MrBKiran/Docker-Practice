## 1
`docker ps --size` shows two sizes. The first is what the container itself wrote. The one marked "virtual" includes the image.
## 2
Even a change of permissions counts as a change to the file.
## 3
When you mount an empty volume, Docker fills it with what the image has in that folder. After that, writes go to the volume.
