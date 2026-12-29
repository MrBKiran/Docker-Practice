mnt() { insp live-site '{{range .Mounts}}{{if eq .Destination "/usr/share/nginx/html"}}'"$1"'{{end}}{{end}}'; }
want "live-site is running" "docker logs live-site says why, if it stopped." running live-site
want "the folder is a bind mount" "Mount it with type=bind, not as a volume." eq "$(mnt '{{.Type}}')" bind
want "the container can only read it" "Add readonly to the mount." eq "$(mnt '{{.RW}}')" false
want "http://localhost:8080 shows your change" "Edit site/index.html so that it says: Edited while running" page http://localhost:8080 'Edited while running'
want "the page comes from your file" "Change the file in this folder, not inside the container." file_has site/index.html 'Edited while running'
