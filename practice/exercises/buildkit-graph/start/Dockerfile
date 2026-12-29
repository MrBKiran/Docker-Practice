FROM alpine:3.25
RUN sleep 5 && echo "styles" > /css.txt
RUN sleep 5 && echo "scripts" > /js.txt
RUN sleep 10 && echo "documentation" > /docs.txt
CMD ["cat", "/css.txt", "/js.txt"]
