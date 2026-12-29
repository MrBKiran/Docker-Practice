# How the build cache works

```bash
docker build -t cache:1 .
echo "second message" > message.txt
docker build -t cache:2 .
```

Now the stamp goes first, because it doesn't depend on the message:

```dockerfile file=Dockerfile
FROM alpine:3.25
RUN cat /proc/sys/kernel/random/uuid > /stamp
COPY message.txt /message.txt
CMD ["cat", "/stamp", "/message.txt"]
```

```bash
docker build -t cache:3 .
echo "third message" > message.txt
docker build -t cache:4 .
docker build --no-cache -t cache:5 .
for n in 1 2 3 4 5; do echo "== cache:$n"; docker run --rm cache:$n; done
```

**What to take away:** for `RUN`, Docker only looks at the text of the line. `RUN` with a download can keep giving you an old result until something above it changes or you use `--no-cache`.
