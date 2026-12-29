FROM golang:1.27-alpine AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /greet .

FROM alpine:3.25
COPY --from=build /greet /usr/local/bin/greet
CMD ["greet"]
