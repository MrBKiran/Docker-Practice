docker volume create shop-data
docker run --rm -v shop-data:/d alpine:3.25 sh -c 'mkdir -p /d/orders; for n in 1 2 3; do echo "order $n: $((n * 7)) lamps" > /d/orders/$n.txt; done; echo open > /d/status'
