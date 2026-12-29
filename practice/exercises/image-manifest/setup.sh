docker build --provenance=false -t puzzle:1.0 - <<'D'
FROM alpine:3.25
RUN echo "Layers never forget." > /message.txt
RUN rm /message.txt
LABEL lab.note="look in the layers"
D
