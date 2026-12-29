## 1
The file starts with `services:`. Each service is a name below it, indented by two spaces.
## 2
Below a service, `build: .` builds this folder, and `image: redis:8-alpine` uses a ready-made image. `ports:` is a list: `- "8080:8000"`.
## 3
`docker compose up -d` starts it, `docker compose ps` shows it, and `docker compose logs web` shows what the app says.
