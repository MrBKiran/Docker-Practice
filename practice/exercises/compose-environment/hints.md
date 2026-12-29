## 1
`${NAME:-value}` uses the value when `NAME` is missing or empty.
## 2
`${NAME:?message}` stops with that message when `NAME` is missing or empty.
## 3
`docker compose config` shows the file with everything filled in. You can test another value with `WEB_PORT=9999 docker compose config`.
