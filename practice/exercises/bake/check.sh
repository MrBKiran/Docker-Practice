pr() { docker buildx bake --print 2>/dev/null | jq -r "$1" 2>/dev/null; }
want "docker-bake.hcl can be read" "docker buildx bake --print says what is wrong." docker buildx bake --print
want "without a name it builds web and worker" "It would build: $(pr '.group.default.targets | join(" ")')" eq "$(pr '.group.default.targets | sort | join(" ")')" "web worker"
want "the tag is dev by default" "variable \"TAG\" { default = \"dev\" }" eq "$(pr '[.target.web.tags[0], .target.worker.tags[0]] | join(" ")')" "bake-web:dev bake-worker:dev"
want "the company is written only once" "Put args into one shared target, and let web and worker inherit it." eq "$(grep -c 'Lamp & Co' docker-bake.hcl)" 1
want "bake-web:2.0 knows its company" "TAG=2.0 docker buildx bake" eq "$(docker run --rm bake-web:2.0 2>/dev/null)" "web of Lamp & Co."
want "bake-worker:2.0 knows its company" "TAG=2.0 docker buildx bake" eq "$(docker run --rm bake-worker:2.0 2>/dev/null)" "worker of Lamp & Co."
