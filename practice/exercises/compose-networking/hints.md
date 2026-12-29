## 1
Networks are declared at the left edge of the file under `networks:`, and each service lists the ones it uses.
## 2
`internal: true` below a network cuts it off from the outside.
## 3
`docker compose up -d` compares the file with what runs and replaces what changed. You don't need `down` first.
