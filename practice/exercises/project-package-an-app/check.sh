rebuild() {
  local t n; t=$(mktemp -d); cp -R . "$t/"
  docker build -q -t shop-front:check "$t" || return 1
  echo "// changed $RANDOM$RANDOM" >>"$t/server.js"
  docker build --progress=plain -t shop-front:check "$t" >"$t/log" 2>&1 || return 1
  n=$(grep -m1 -oE '^#[0-9]+ \[[^]]*\] RUN.*npm (ci|install)' "$t/log" | cut -d' ' -f1)
  [ -n "$n" ] && grep -q "^$n CACHED" "$t/log"
}
stops() { docker rm -f shop-front-check; docker run -d --name shop-front-check shop-front:1.0 || return 1; sleep 2; local t=$SECONDS; docker stop shop-front-check; [ $((SECONDS - t)) -le 5 ]; }
inside() { docker run --rm --entrypoint sh shop-front:1.0 -c "$1"; }
want "the image shop-front:1.0 exists" "docker build --build-arg APP_VERSION=1.0 -t shop-front:1.0 ." image shop-front:1.0
want "it starts from node:24-alpine" "Look at the FROM line of the last stage." has "$(dockerfile)" 'FROM.*node:24-alpine'
want "shop-front is running" "docker run -d --name shop-front -p 8080:3000 shop-front:1.0" running shop-front
want "http://localhost:8080 shows version 1.0" "ARG alone is gone when the build ends. The container needs it as ENV." page http://localhost:8080 'version 1\.0'
want "express is installed" "Run npm ci in the image." inside 'find / -type d -path "*node_modules/express" 2>/dev/null | grep -q .'
want "the development packages are not" "prettier is in the image. Use npm ci --omit=dev, and keep your own node_modules out." not inside 'find / -type d -path "*node_modules/prettier" -not -path "/usr/*" 2>/dev/null | grep -q .'
want ".env and test/ are not in the image" "Use a .dockerignore file." inside '! find / \( -name .env -o -name server.test.js \) -not -path "/proc/*" 2>/dev/null | grep -q .'
want "a change in the code doesn't install the packages again" "Copy the two package files and install before you copy the code." rebuild
want "it doesn't run as root" "USER node" differ "$(docker exec shop-front id -u 2>/dev/null)" 0
want "it stops in time, by itself" "npm and a shell don't pass the signal on. Start node directly." stops
want "it closed properly" "docker logs shows \"Closing the shop\" when the signal arrived." has "$(docker logs shop-front-check 2>&1)" 'Closing the shop'
docker rm -f shop-front-check >/dev/null 2>&1; docker image rm shop-front:check >/dev/null 2>&1
