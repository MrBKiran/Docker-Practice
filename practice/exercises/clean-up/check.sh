want "the three stopped containers are gone" "docker ps -a shows what is left." empty "$(docker ps -aq --filter label=lab=clean-up --filter status=exited)"
want "keep-me is still running" "It was in use. lab reset brings the mess back, so you can try again." running keep-me
want "the images junk:1 and junk:2 are gone" "docker image rm junk:1 junk:2" empty "$(docker image ls -q --filter label=lab=clean-up)"
want "the volume junk-data is gone" "docker volume rm junk-data" not volume junk-data
want "keep-data still holds its file" "It was worth keeping. lab reset brings the mess back, so you can try again." \
  has "$(volume keep-data >/dev/null 2>&1 && docker run --rm -v keep-data:/d alpine:3.25 cat /d/file)" 'worth keeping'
