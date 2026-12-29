docker network create shop-flat
docker run -d --name shop-web --network shop-flat nginx:alpine
docker run -d --name shop-api --network shop-flat traefik/whoami
docker run -d --name shop-db --network shop-flat redis:8-alpine
