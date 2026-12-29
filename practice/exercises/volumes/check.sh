note() { local i; for i in $(seq 15); do docker exec notes-db-2 psql -h 127.0.0.1 -U postgres -tAc 'SELECT text FROM notes' 2>/dev/null | grep -q 'still here' && return; sleep 1; done; return 1; }
want "the volume notes-data exists" "Give the volume this name when you start the container." volume notes-data
want "notes-db is gone" "docker rm -f notes-db" gone notes-db
want "notes-db-2 is running" "docker logs notes-db-2 says why, if it stopped." running notes-db-2
want "notes-db-2 uses the volume" "Mount notes-data at /var/lib/postgresql." has "$(insp notes-db-2 '{{range .Mounts}}{{.Name}}:{{.Destination}} {{end}}')" 'notes-data:/var/lib/postgresql '
want "your note is still there" "The table notes should hold the text: still here. Was the volume mounted at the same path both times?" note
