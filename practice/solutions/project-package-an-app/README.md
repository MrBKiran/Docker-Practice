# Project: package an app from nothing

```text file=.dockerignore
*
!package.json
!package-lock.json
!server.js
```

```dockerfile file=Dockerfile
FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server.js .

ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION
USER node
EXPOSE 3000
CMD ["node", "server.js"]
```

```bash
docker build --build-arg APP_VERSION=1.0 -t shop-front:1.0 .
docker run -d --name shop-front -p 8080:3000 shop-front:1.0
sleep 1
curl -s localhost:8080
```

Three choices worth a second look:

- `.dockerignore` leaves out everything and then allows three files. A new secret file can't slip in.
- `ARG APP_VERSION` stands near the end. A new version number doesn't make the steps above it run again.
- The files belong to root and the app runs as `node`, so the app can read its own code and can't change it.
