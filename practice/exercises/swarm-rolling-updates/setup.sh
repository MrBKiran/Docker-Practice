. "$ROOT/lib/swarm.sh"
swarm_on
for v in 1 2; do printf 'FROM alpine:3.25\nCMD ["sh", "-c", "trap exit TERM; echo shop version %s is open; while true; do sleep 1; done"]\n' $v | docker build -t shop:$v -; done
printf 'FROM alpine:3.25\nCMD ["sh", "-c", "echo shop version 3 is broken; exit 1"]\n' | docker build -t shop:3 -
