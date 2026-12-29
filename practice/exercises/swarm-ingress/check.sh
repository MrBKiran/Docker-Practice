ask() { docker exec node1 wget -qO- -T 5 "http://10.88.0.1$1:$2"; }
s() { docker exec node1 docker service inspect -f "$2" "$1" 2>/dev/null; }
mode() { s "$1" '{{range .Endpoint.Spec.Ports}}{{.PublishMode}} {{.PublishedPort}}{{end}}'; }
want "direct is published on 8090 in the mode host" "--publish published=8090,target=80,mode=host" eq "$(mode direct)" "host 8090"
want "direct answers on node3" "--constraint node.hostname==node3" ask 3 8090
want "direct doesn't answer on node2" "In the mode host, the port is only open where the container runs." not ask 2 8090
want "front has 1 copy and is published on 8080" "--publish published=8080,target=80" eq "$(mode front) $(s front '{{.Spec.Mode.Replicated.Replicas}}')" "ingress 8080 1"
for n in 1 2 3; do want "front answers on node$n" "The machine needs the kernel module ip_vs for this. If the other machines answer, give it a moment and try again." ask $n 8080; done
