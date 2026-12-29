docker build -t chowner:1.0 - <<'D'
FROM alpine:3.25
CMD ["sh", "-c", "touch /srv/report && chown nobody /srv/report && echo 'ready' && exec sleep 86400"]
D
