# BuildKit runs a graph

```dockerfile file=Dockerfile
FROM alpine:3.25 AS css
RUN sleep 5 && echo "styles" > /css.txt

FROM alpine:3.25 AS js
RUN sleep 5 && echo "scripts" > /js.txt

FROM alpine:3.25 AS docs
RUN sleep 10 && echo "documentation" > /docs.txt

FROM alpine:3.25
COPY --from=css /css.txt /css.txt
COPY --from=js /js.txt /js.txt
CMD ["cat", "/css.txt", "/js.txt"]
```

```bash
time docker build --no-cache -t site:1.0 .
docker run --rm site:1.0
docker build --target docs -t site:docs .
```

**What to take away:** stages aren't only for small images. A front end, a back end and the tests in stages of their own build side by side, and a change in one leaves the cache of the others alone.
