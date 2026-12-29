FROM alpine:3.25
RUN date -u > /built-at
COPY app.txt /app.txt
CMD ["cat", "/built-at", "/app.txt"]
