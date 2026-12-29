timed() { local t=$SECONDS; docker build --no-cache -q -t site:check . || return 1; took=$((SECONDS - t)); }
took=99
want "the image site:1.0 exists" "docker build -t site:1.0 ." image site:1.0
want "it holds the styles and the scripts" "docker run --rm site:1.0" eq "$(docker run --rm site:1.0 cat /css.txt /js.txt 2>/dev/null | tr '\n' ' ')" "styles scripts "
want "it doesn't hold the documentation" "The last stage shouldn't use the stage docs." not docker run --rm site:1.0 test -e /docs.txt
want "the stage docs builds by itself" "docker build --target docs -t site:docs ." docker build -q --target docs -t site:docs .
want "it builds without the cache" "docker build --no-cache ." timed
want "the two steps run at the same time" "The build took $took seconds. Each slow step has to be in a stage of its own." atmost "$took" 9
docker image rm site:check >/dev/null 2>&1
