FROM alpine:3.25
RUN dd if=/dev/urandom of=/tmp/download.bin bs=1M count=40
RUN sha256sum /tmp/download.bin > /checksum.txt
RUN rm /tmp/download.bin
CMD ["cat", "/checksum.txt"]
