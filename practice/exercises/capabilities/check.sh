want "minimal is running" "docker logs minimal says what it wasn't allowed to do." running minimal
want "it runs from chowner:1.0" "Use the image chowner:1.0." eq "$(insp minimal '{{.Config.Image}}')" chowner:1.0
want "all capabilities were taken away" "--cap-drop ALL" eq "$(insp minimal '{{json .HostConfig.CapDrop}}' | tr '[:lower:]' '[:upper:]')" '["ALL"]'
want "only one was given back, the right one" "It has: $(insp minimal '{{json .HostConfig.CapAdd}}')" has "$(insp minimal '{{json .HostConfig.CapAdd}}')" '^\["(CAP_)?CHOWN"\]$'
want "it isn't privileged" "Leave out --privileged. It gives everything back." eq "$(insp minimal '{{.HostConfig.Privileged}}')" false
