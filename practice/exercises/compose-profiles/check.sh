P=compose-profiles
list() { docker compose "$@" config --services 2>/dev/null | sort | tr '\n' ' '; }
want "compose.yaml is valid" "docker compose config says what is wrong." docker compose config -q
want "a plain up starts web and cache" "It would start: $(list)" eq "$(list)" "cache web "
want "the profile tools adds inspector" "It would start: $(list --profile tools)" eq "$(list --profile tools)" "cache inspector web "
want "the profile test adds load-test" "It would start: $(list --profile test)" eq "$(list --profile test)" "cache load-test web "
want "web, cache and inspector are running" "docker compose --profile tools up -d" eq "$(for s in web cache inspector; do insp "$(svc $P $s)" '{{.State.Running}}'; done | tr -d '\n')" truetruetrue
want "load-test was not started" "docker compose --profile test rm -sf load-test removes it." empty "$(svc $P load-test)"
