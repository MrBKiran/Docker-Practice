key() { local i c; for i in $(seq 15); do c=$(docker ps -q --filter label=com.docker.swarm.service.name=reader | head -1); [ "$(docker exec "$c" cat /run/secrets/api_key 2>/dev/null)" = new-key ] && return; sleep 1; done; return 1; }
want "the service reader exists" "docker service create --name reader ... alpine:3.25 sleep 86400" docker service inspect reader
want "the secret api_key_v2 exists" "printf 'new-key' | docker secret create api_key_v2 -" docker secret inspect api_key_v2
want "reader gets api_key_v2 as the file api_key" "It gets: $(docker service inspect -f '{{range .Spec.TaskTemplate.ContainerSpec.Secrets}}{{.SecretName}} as {{.File.Name}} {{end}}' reader 2>/dev/null)" \
  eq "$(docker service inspect -f '{{range .Spec.TaskTemplate.ContainerSpec.Secrets}}{{.SecretName}} {{.File.Name}};{{end}}' reader 2>/dev/null)" "api_key_v2 api_key;"
want "the file holds new-key" "Create the secret with printf, so that no line break gets into it." key
want "api_key_v1 is gone" "docker secret rm api_key_v1" not docker secret inspect api_key_v1
