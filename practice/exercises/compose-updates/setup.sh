for v in 1.0 2.0; do printf 'FROM nginx:alpine\nRUN echo "version %s" > /usr/share/nginx/html/index.html\n' $v | docker build -t shop-page:$v -; done
docker compose up -d
docker compose exec -T cache redis-cli set basket "3 lamps"
docker inspect -f '{{.State.StartedAt}}' "$(docker compose ps -q cache)" > .cache-started
