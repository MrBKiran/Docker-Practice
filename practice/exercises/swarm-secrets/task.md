A swarm stores secrets encrypted and gives them only to the services that need them. A secret can't be changed, so you replace it with a new one. Your engine is in swarm mode already.

1. Create the secret `api_key_v1` with the value `old-key`.
2. Create a service called `reader` from `alpine:3.25` with the command `sleep 86400`. It gets the secret as the file `/run/secrets/api_key`, without the `_v1`.
3. The key has leaked. Create `api_key_v2` with the value `new-key`, and swap the two in the running service with one command. The file keeps its name, so the app doesn't have to know.
4. Remove `api_key_v1`.

**Done when** `reader` sees `new-key` in the same file, and the old secret is gone.

Docs: [Manage sensitive data with Docker secrets](https://docs.docker.com/engine/swarm/secrets/), [Rotate a secret](https://docs.docker.com/engine/swarm/secrets/#example-rotate-a-secret)
