nets() { insp "$1" '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}'; }
want "all three are still running" "docker start brings back one that stopped." eq "$(insp shop-web '{{.State.Running}}')$(insp shop-api '{{.State.Running}}')$(insp shop-db '{{.State.Running}}')" truetruetrue
want "shop-web is only on shop-front-net" "It is on: $(nets shop-web)" eq "$(nets shop-web)" "shop-front-net "
want "shop-api is on both new networks" "It is on: $(nets shop-api)" eq "$(nets shop-api)" "shop-back-net shop-front-net "
want "shop-db is only on shop-back-net" "It is on: $(nets shop-db)" eq "$(nets shop-db)" "shop-back-net "
want "shop-back-net has no way to the internet" "Create it with --internal. A network can't be changed afterwards, so remove it and make it again." eq "$(docker network inspect -f '{{.Internal}}' shop-back-net 2>/dev/null)" true
want "shop-web reaches shop-api" "docker exec shop-web wget -qO- http://shop-api" docker exec shop-web wget -qO- -T 3 http://shop-api
want "shop-web can't reach shop-db" "They still share a network." not docker exec shop-web nc -z -w 2 shop-db 6379
