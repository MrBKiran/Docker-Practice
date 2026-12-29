look() { docker run --rm placed:1.0 "$@"; }
want "the image placed:1.0 exists" "Write the Dockerfile, then docker build -t placed:1.0 ." image placed:1.0
want "the working folder is /srv/app" "Use WORKDIR." eq "$(image_cfg placed:1.0 '{{.Config.WorkingDir}}')" /srv/app
want "server.py is directly in /srv/app" "Not in /srv/app/src." look test -f /srv/app/server.py
want "public/ is complete" "You need /srv/app/public/index.html and /srv/app/public/img/logo.txt." look sh -c 'test -f /srv/app/public/index.html && test -f /srv/app/public/img/logo.txt'
want "the theme is unpacked" "You need /srv/app/theme/css/main.css. One of the two copy instructions unpacks tar files." look test -f /srv/app/theme/css/main.css
want "public/ belongs to nobody" "COPY has an option for the owner." eq "$(look stat -c %U /srv/app/public/index.html 2>/dev/null)" nobody
want "it runs python server.py" "Use CMD." eq "$(docker run --rm placed:1.0 2>/dev/null)" server
