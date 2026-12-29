## 1
All three points go below `deploy:`. They're called `replicas`, `placement: constraints:` and `resources: limits: memory:`.
## 2
The rule for workers is the text `node.role == worker`.
## 3
`docker node update --availability drain node2`, run on `node1`. `docker stack ps demo` shows where everything runs.
