FROM alpine:3.25
WORKDIR /app
ARG TOKEN
COPY fetch.sh .
RUN TOKEN=$TOKEN ./fetch.sh
CMD ["cat", "/app/private.txt"]
