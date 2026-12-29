## 1
`EXPOSE` is the note about the port. It doesn't open anything by itself.
## 2
`docker run -P` (a capital P) publishes every port that the image exposes, each on a free port of your machine.
## 3
`docker port configured` shows which port that is.
