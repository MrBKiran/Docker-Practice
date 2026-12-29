L='--label lab=clean-up'
for n in 1 2; do printf 'FROM alpine:3.25\nLABEL lab=clean-up\nRUN echo junk %s > /junk\n' "$n" | docker build -t "junk:$n" -; done
docker volume create $L junk-data
docker volume create $L keep-data
docker run --rm -v keep-data:/d alpine:3.25 sh -c 'echo "worth keeping" > /d/file'
for n in 1 2 3; do docker run $L --name "old-$n" junk:1 true; done
docker run -d $L --name keep-me alpine:3.25 sleep 86400
