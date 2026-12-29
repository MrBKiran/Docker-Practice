docker run -d --name sharing-registry -p 5000:5000 registry:3
printf 'FROM nginx:alpine\nRUN echo "shared page" > /usr/share/nginx/html/index.html\n' | docker build -t localhost:5000/shop-page:1.0 -
for i in 1 2 3 4 5; do docker push localhost:5000/shop-page:1.0 && break; sleep 1; done
