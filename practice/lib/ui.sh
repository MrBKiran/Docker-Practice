# Colours, messages and a small Markdown printer. Sourced by bin/lab.
if [ -t 1 ] || [ -n "${LAB_COLOR:-}" ]; then
  B=$'\e[1m' D=$'\e[2m' G=$'\e[32m' R=$'\e[31m' Y=$'\e[33m' C=$'\e[36m' N=$'\e[0m'
else
  B='' D='' G='' R='' Y='' C='' N=''
fi
OK="$G✓$N" NO="$R✗$N" HERE="$Y▸$N"

say()  { printf '%s\n' "$*"; }
die()  { printf '%s\n' "$*" >&2; exit 1; }
trim() { local s=$1; s=${s#"${s%%[![:space:]]*}"}; printf '%s' "${s%"${s##*[![:space:]]}"}"; }

# ask "Question?" y|n   The second word is the answer that Enter gives.
ask() {
  local a hint='[y/N]'; [ "$2" = y ] && hint='[Y/n]'
  if [ ! -t 0 ]; then [ "$2" = y ]; return; fi
  read -r -p "$1 $hint " a || a=''
  case ${a:-$2} in [Yy]*) return 0 ;; *) return 1 ;; esac
}

# Prints Markdown so that it reads well in a terminal.
md() {
  awk -v b="$B" -v d="$D" -v c="$C" -v n="$N" '
    # Each function saves RSTART and RLENGTH, because the next match() replaces them.
    function inline(s,   out, i, l) {
      out = ""
      while (match(s, /`[^`]+`/)) {
        i = RSTART; l = RLENGTH
        out = out bold(substr(s, 1, i - 1)) c substr(s, i + 1, l - 2) n
        s = substr(s, i + l)
      }
      return out bold(s)
    }
    function bold(s,   out, i, l) {
      out = ""
      while (match(s, /\*\*[^*]+\*\*/)) {
        i = RSTART; l = RLENGTH
        out = out link(substr(s, 1, i - 1)) b substr(s, i + 2, l - 4) n
        s = substr(s, i + l)
      }
      return out link(s)
    }
    function link(s,   out, t, i, l, k) {
      out = ""
      while (match(s, /\[[^]]+\]\([^)]+\)/)) {
        i = RSTART; l = RLENGTH; t = substr(s, i, l); k = index(t, "](")
        out = out substr(s, 1, i - 1) substr(t, 2, k - 2) " " d "(" substr(t, k + 2, length(t) - k - 2) ")" n
        s = substr(s, i + l)
      }
      return out s
    }
    /^```/ { code = !code; if (code) { i = match($0, /file=/); if (i) print "    " d substr($0, i + 5) n } next }
    code   { print "    " c $0 n; next }
    /^#+ / { sub(/^#+ /, ""); print b inline($0) n; next }
           { print inline($0) }
  '
}

# Turns the fenced blocks of a worked solution into a script: "bash" blocks run,
# and a block with file=<path> becomes that file. Other blocks are only for reading.
solution_script() {
  awk '
    /^```/ && !on {
      on = 1; mode = ""
      if (match($0, /file=[^ ]+/)) { mode = "file"; f = substr($0, RSTART + 5, RLENGTH - 5)
        print "mkdir -p \"$(dirname \"" f "\")\""; print "cat >\"" f "\" <<'\''LAB_FILE_END'\''" }
      else if ($0 ~ /^```bash *$/) mode = "run"
      next
    }
    /^```/ && on { if (mode == "file") print "LAB_FILE_END"; on = 0; next }
    on && mode != "" { print }
  ' "$1"
}
