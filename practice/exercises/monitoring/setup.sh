docker run -d --name lamp alpine:3.25 sh -c 'while :; do :; done'
docker run -d --name desk alpine:3.25 sleep 86400
docker run -d --name chair alpine:3.25 sh -c 'x=$(head -c 60000000 /dev/zero | tr "\0" x); while :; do sleep 60; done'
docker run --name window alpine:3.25 sh -c 'exit 17' || true
docker rm window
docker inspect -f '{{.State.StartedAt}}' lamp > .lamp-started
