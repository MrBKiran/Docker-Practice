printf 'FROM alpine:3.25\nRUN mkdir /data && dd if=/dev/urandom of=/data/world.bin bs=1M count=20\n' | docker build -t atlas:1.0 -
docker run -d --name red atlas:1.0 sh -c 'chmod 600 /data/world.bin; sleep 86400'
docker run -d --name green atlas:1.0 sh -c 'cat /data/world.bin > /dev/null; sleep 86400'
docker run -d --name blue atlas:1.0 sh -c 'echo x >> /data/world.bin; sleep 86400'
