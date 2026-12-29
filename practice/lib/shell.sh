# Sourced by .bashrc and .zshrc. It lets "lab start" take you to the exercise's folder,
# which a program can't do for the terminal that called it.
lab() {
  command lab "$@" || return
  local dir=""
  case "${1:-}" in
    start | next | reset) dir=$(command lab _dir) ;;
    play) [ -n "${2:-}" ] && dir=$(command lab _dir play) ;;
  esac
  if [ -n "$dir" ] && [ -d "$dir" ]; then cd "$dir" || return; fi
}
