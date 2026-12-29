#!/bin/sh
# Usage: ./build.sh <file.tar>
docker buildx build --no-cache --output "type=oci,dest=$1" .
