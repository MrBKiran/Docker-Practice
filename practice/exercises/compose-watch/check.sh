rule() { docker compose config --format json 2>/dev/null | jq -r --arg a "$1" --arg p "$(pwd)/$2" '[.services[].develop.watch[]? | select(.action==$a and (.path | rtrimstr("/"))==$p)] | length'; }
sync_works() {
  local f=watch-check-$RANDOM.txt pid i r=1
  timeout 40 docker compose watch --no-up & pid=$!
  sleep 3; echo "synced $f" >"site/$f"
  for i in $(seq 15); do curl -fsS "http://localhost:8080/$f" | grep -q "synced $f" && { r=0; break; }; sleep 1; done
  rm -f "site/$f"; sleep 1; kill $pid; wait $pid; return $r
}
want "compose.yaml is valid" "docker compose config says what is wrong." docker compose config -q
want "there is a sync rule for site/" "action: sync, path: ./site, and target: /usr/share/nginx/html" eq "$(rule sync site)" 1
want "there is a rebuild rule for nginx.conf" "action: rebuild, path: ./nginx.conf" eq "$(rule rebuild nginx.conf)" 1
want "web is running" "docker compose up -d" svc_running compose-watch web
want "a new file reaches the container" "I ran docker compose watch, added a file to site/ and it didn't show up on the page. Check the target." sync_works
