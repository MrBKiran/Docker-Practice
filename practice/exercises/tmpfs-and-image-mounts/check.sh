m() { insp workbench '{{range .HostConfig.Mounts}}{{if eq .Target "'"$1"'"}}{{.Type}}{{end}}{{end}}{{range $k, $v := .HostConfig.Tmpfs}}{{if eq $k "'"$1"'"}}tmpfs{{end}}{{end}}'; }
kb() { docker exec workbench df -k /scratch 2>/dev/null | awk 'END {print $2}'; }
want "workbench is running" "docker run -d --name workbench --mount ... --mount ... alpine:3.25 sleep 3600" running workbench
want "/scratch is a tmpfs" "Use --mount type=tmpfs,target=/scratch" eq "$(m /scratch)" tmpfs
want "/scratch holds 16 MB at most" "It holds $(kb) KB now. Set tmpfs-size." eq "$(kb)" 16384
want "/nginx is an image mount" "Use --mount type=image,source=nginx:alpine,target=/nginx" eq "$(m /nginx)" image
want "page.html is nginx's page" "Read it from /nginx/usr/share/nginx/html/index.html in the container." file_has page.html 'Welcome to nginx'
