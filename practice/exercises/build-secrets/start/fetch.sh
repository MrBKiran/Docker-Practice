#!/bin/sh
# Pretends to fetch a private package. It only works with the right token.
if [ "$(printf '%s' "$TOKEN" | sha256sum | cut -c1-16)" != "c6c6b105a4487422" ]; then
  echo "fetch.sh: wrong token or no token" >&2
  exit 1
fi
echo "the private package" > /app/private.txt
