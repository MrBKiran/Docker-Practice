## 1
Both files start with `services:` and `web:`, and hold only what is different.
## 2
`docker compose -f compose.yaml -f compose.prod.yaml config` shows the result for the server without starting anything.
## 3
For the memory limit, use `mem_limit: 128m` or the longer `deploy: resources: limits: memory: 128M`.
