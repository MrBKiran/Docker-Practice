FROM alpine:3.25
COPY message.txt /message.txt
RUN cat /proc/sys/kernel/random/uuid > /stamp
CMD ["cat", "/stamp", "/message.txt"]
