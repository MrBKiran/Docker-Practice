## 1
The flag is `--restart <policy>`. The policies are `no`, `on-failure[:max-retries]`, `always` and `unless-stopped`.
## 2
`always` and `unless-stopped` differ in one thing: whether a container that you stopped by hand comes back when Docker itself restarts.
## 3
`docker inspect -f '{{.RestartCount}}' flaky` tells you how often it was restarted.
