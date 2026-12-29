want "no-chmod.json is valid JSON" "jq . no-chmod.json says where the mistake is." jq . no-chmod.json
want "strict is running" "docker run -d --name strict --security-opt seccomp=no-chmod.json alpine:3.25 sleep 3600" running strict
want "strict uses your profile" "Remove strict and start it again with --security-opt seccomp=no-chmod.json" has "$(insp strict '{{json .HostConfig.SecurityOpt}}')" 'seccomp=.*chmod'
want "chmod is refused" "docker exec strict chmod 777 /tmp still works. Are all four names in the rule?" not docker exec strict chmod 777 /tmp
want "the refusal comes from the profile" "The message should say: Operation not permitted" has "$(docker exec strict chmod 777 /tmp 2>&1)" 'not permitted'
want "everything else still works" "docker exec strict touch /tmp/x" docker exec strict touch /tmp/x
