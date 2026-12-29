docker run -d --name remote-engine --privileged -p 127.0.0.1:2376:2376 docker:29-dind
for _ in $(seq 60); do docker exec remote-engine docker info >/dev/null 2>&1 && break; sleep 1; done
docker save alpine:3.25 | docker exec -i remote-engine docker load
docker cp remote-engine:/certs/client certs
chmod -R u+rwX certs
