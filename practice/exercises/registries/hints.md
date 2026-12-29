## 1
The part of an image name before the first `/` is the registry, if it holds a dot, a colon or is `localhost`. Without one, Docker uses Docker Hub.
## 2
`docker push <name>` takes the destination from the name, which is why you tag the image first.
## 3
`docker image rm localhost:5000/team/web:1.0` removes that name. `docker pull` brings it back.
