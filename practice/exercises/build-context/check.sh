want ".dockerignore exists" "Create it next to the Dockerfile." is_file .dockerignore
want "the Dockerfile still says COPY . ." "Leave the Dockerfile as it was. lab reset brings it back." file_has Dockerfile '^COPY \. \.'
want "the image tidy:1.0 exists" "docker build -t tidy:1.0 ." image tidy:1.0
files=$(docker run --rm tidy:1.0 find . -type f 2>/dev/null | sort | tr '\n' ' ')
want "app.py and docs/help.txt are in the image" "The image holds: ${files:-nothing}" eq "$(tr ' ' '\n' <<<"$files" | grep -cxE './app.py|./docs/help.txt')" 2
want "nothing else is in the image" "The image also holds other files: $files" eq "$files" "./app.py ./docs/help.txt "
