## 1
`curl --unix-socket /var/run/docker.sock http://localhost/version` sends a request through the socket.
## 2
The body for creating a container is JSON: `{"Image": "alpine:3.25", "Cmd": ["echo", "hello from the API"]}`. Tell the daemon it's JSON with `-H 'Content-Type: application/json'`.
## 3
`curl` sends a `POST` when you give it a body with `-d`. For a `POST` without a body, use `-X POST`.
