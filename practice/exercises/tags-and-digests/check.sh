id() { image_cfg "$1" '{{.Id}}'; }
dig=$(image_cfg alpine:3.25 '{{range .RepoDigests}}{{println .}}{{end}}' | sed -n 's/^alpine@//p' | head -1)
want "mybase:3.25 is alpine:3.25" "docker image tag alpine:3.25 mybase:3.25" eq "$(id mybase:3.25)" "$(id alpine:3.25)"
want "mybase:stable is alpine:3.25" "docker image tag alpine:3.25 mybase:stable" eq "$(id mybase:stable)" "$(id alpine:3.25)"
want "answer.txt has the digest" "It should be sha256: and 64 letters and digits, from docker image ls --digests alpine" eq "$(answer | sed 's/^alpine@//')" "$dig"
want "pinned is running" "docker run -d --name pinned alpine@sha256:... sleep 3600" running pinned
want "pinned was started by digest" "The image name you give to docker run should be alpine@sha256:..., without a tag." has "$(insp pinned '{{.Config.Image}}')" '@sha256:'
