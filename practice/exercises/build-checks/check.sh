want "the checks find nothing" "docker build --check . lists what is left." docker build --check .
want "no check is switched off" "Remove the line with check=skip and fix the point instead." file_lacks Dockerfile 'check *= *skip'
want "checked:1.0 still works" "docker build -t checked:1.0 . and docker run --rm checked:1.0" eq "$(docker run --rm checked:1.0 2>/dev/null)" "Hello, everything is in order."
want "the app stops cleanly" "Use the list form of CMD." eq "$(image_cfg checked:1.0 '{{json .Config.Cmd}}')" '["sh","run.sh"]'
