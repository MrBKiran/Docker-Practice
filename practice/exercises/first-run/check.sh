want "a container called hello exists" "Use docker run --name hello hello-world" exists hello
want "it was made from hello-world" "Remove it with docker rm hello, then run the image hello-world." has "$(insp hello '{{.Config.Image}}')" '^hello-world'
want "a container called greeter exists" "Use docker run --name greeter alpine:3.25 and a command after it." exists greeter
want "greeter printed a line with Docker in it" "docker logs greeter shows what it printed." has "$(docker logs greeter 2>&1)" docker
want "both ended without an error" "docker ps -a shows Exited (0) for a container that ended well." \
  eq "$(insp hello '{{.State.Status}} {{.State.ExitCode}}')$(insp greeter '{{.State.Status}} {{.State.ExitCode}}')" "exited 0exited 0"
