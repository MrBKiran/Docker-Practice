for n in 1 2 3; do want "page-$n is running from nginx:alpine" "docker run -d --name page-$n nginx:alpine" eq "$(insp page-$n '{{.State.Running}} {{.Config.Image}}')" "true nginx:alpine"; done
pg() { docker exec "page-$1" cat /usr/share/nginx/html/index.html 2>/dev/null; }
want "page-2 says: I am different" "Replace the file inside page-2 with docker exec page-2 sh -c '...'" has "$(pg 2)" 'I am different'
want "page-1 and page-3 are unchanged" "Only page-2 should change." has "$(pg 1)$(pg 3)" 'Welcome to nginx.*'
want "page-1 and page-3 don't have your line" "Remove the one you changed by mistake and start it again." lacks "$(pg 1)$(pg 3)" 'I am different'
