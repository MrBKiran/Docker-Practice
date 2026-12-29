docker build -t orders:1.0 - <<'D'
FROM alpine:3.25
CMD ["sh", "-c", "echo 'orders is starting'; if [ -z \"$ORDERS_REGION\" ]; then echo 'ERROR: ORDERS_REGION is not set. Example: ORDERS_REGION=south' >&2; exit 42; fi; echo \"orders is ready for region $ORDERS_REGION\"; exec sleep 86400"]
D
docker run --name orders orders:1.0 || true
