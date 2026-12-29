# Removes exactly what an exercise names in its "owns" file, and nothing else.
# Sourced by bin/lab. Each line of "owns" is: kind name
#   container web          image shop:1.0        volume notes
#   network shop-net       compose shop          service web
#   stack shop             swarm -               builder lab-builder
#   secret db_password     config site_conf      context lab-remote

each_owned() { [ -f "$ROOT/exercises/$1/owns" ] && grep -v -e '^#' -e '^[[:space:]]*$' "$ROOT/exercises/$1/owns"; }

# Everything that carries a label, such as all containers of a Compose project.
by_label() { docker "$1" ls ${3:-} -q --filter "label=$2" 2>/dev/null; }

clean() {
  local kind name line all; all=$(each_owned "$1")
  # Stacks and services come first, because they'd start their containers again.
  for want in stack service swarm compose container network volume secret config image builder context; do
    while read -r kind name; do
      [ "$kind" = "$want" ] || continue
      case $kind in
        stack) docker stack rm "$name"; wait_stack_gone "$name" ;;
        service) docker service rm "$name" ;;
        # A swarm is only left when this exercise was the one that started it.
        swarm) [ -f "$WORK_ROOT/.swarm" ] && docker swarm leave --force && rm -f "$WORK_ROOT/.swarm" ;;
        compose)
          line="com.docker.compose.project=$name"
          by_label container "$line" -a | xargs -r docker rm -f -v
          by_label network "$line" | xargs -r docker network rm
          by_label volume "$line" | xargs -r docker volume rm ;;
        container) docker rm -f -v "$name" ;;
        network | volume | secret | config) docker "$kind" rm "$name" ;;
        image) docker image rm -f "$name" ;;
        builder) docker buildx rm -f "$name" ;;
        context) docker context rm -f "$name" ;;
      esac
    done <<<"$all" >/dev/null 2>&1
  done
  return 0
}

wait_stack_gone() {
  local i
  for i in $(seq 30); do
    [ -z "$(docker ps -aq --filter "label=com.docker.stack.namespace=$1")$(docker network ls -q --filter "label=com.docker.stack.namespace=$1")" ] && return
    sleep 1
  done
}

# True when something of the exercise can still hold a port or a name.
leftovers() {
  local kind name
  while read -r kind name; do
    case $kind in
      container) docker container inspect "$name" ;;
      network | service) docker "$kind" inspect "$name" ;;
      compose) [ -n "$(by_label container "com.docker.compose.project=$name" -a)" ] ;;
      stack) [ -n "$(docker stack ps -q "$name" 2>/dev/null)" ] ;;
      *) false ;;
    esac >/dev/null 2>&1 && return 0
  done < <(each_owned "$1")
  return 1
}
