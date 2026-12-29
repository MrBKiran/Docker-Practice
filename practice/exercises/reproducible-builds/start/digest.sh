#!/bin/sh
# Prints the digest of an image in a file. Usage: ./digest.sh <file.tar>
tar -xOf "$1" index.json | jq -r '.manifests[0].digest'
