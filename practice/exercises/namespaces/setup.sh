docker run -d --name silent traefik/whoami --port 9417
docker inspect -f '{{.State.StartedAt}}' silent > .silent-started
