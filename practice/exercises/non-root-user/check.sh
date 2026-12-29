want "careful is running" "docker logs careful says why, if it stopped." running careful
want "it runs as user 10001" "It runs as $(docker exec careful id -u 2>/dev/null). Create the user, then USER app." eq "$(docker exec careful id -u 2>/dev/null)" 10001
want "the user comes from the image" "Set USER in the Dockerfile, so that nobody has to remember an option." filled "$(image_cfg careful:1.0 '{{.Config.User}}')"
want "/data is the volume careful-data" "--mount type=volume,source=careful-data,target=/data" has "$(insp careful '{{range .Mounts}}{{.Name}}:{{.Destination}} {{end}}')" 'careful-data:/data '
want "http://localhost:8080 counts visits" "docker logs careful. \"Permission denied\" means that /data belongs to somebody else." page http://localhost:8080 'Visit number [0-9]+'
want "the app can't change its own code" "Leave /app with root." not docker exec careful sh -c 'echo x >> /app/server.py'
