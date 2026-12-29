#!/bin/sh
# Builds the test image and runs it. The tests need the Docker socket, because they
# start containers of their own.
name=${1:-basket-tests:1.0}
docker build -q -t "$name" . && docker run --rm -v /var/run/docker.sock:/var/run/docker.sock "$name"
