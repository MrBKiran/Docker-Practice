## 1
You can put an address in front: `-p <address>:<port on your machine>:<port in the container>`.
## 2
A container's ports can't be changed later. Use `docker rm -f panel` and start a new one.
## 3
Between containers on one network you use the port *in* the container, 80. The published port isn't involved, so it would work without any `-p`.
