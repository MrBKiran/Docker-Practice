rw() { docker container inspect --size -f '{{.SizeRw}}' "$1" 2>/dev/null || echo 999999999; }
want "answer.txt names the containers with a copy" "Compare the first size of each in docker ps --size." eq "$(tr -cs 'a-z' '\n' <answer.txt 2>/dev/null | sort | grep . | tr '\n' ' ')" "blue red "
want "light is running" "docker run -d --name light ... atlas:1.0 sh -c '...'" running light
want "/data in light is the volume atlas-data" "--mount type=volume,source=atlas-data,target=/data" has "$(insp light '{{range .Mounts}}{{.Name}}:{{.Destination}} {{end}}')" 'atlas-data:/data '
want "light changed the file" "Its command should append to /data/world.bin." atleast "$(docker exec light stat -c %s /data/world.bin 2>/dev/null || echo 0)" 20971522
want "the layer of light is almost empty" "It holds $(rw light) bytes." atmost "$(rw light)" 1000000
