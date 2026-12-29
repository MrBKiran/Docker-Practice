FROM alpine:3.25 AS base
WORKDIR /app
COPY ../shared/brand.txt .
COPY app.sh .

FROM base AS test
COPY test.sh .
RUN sh test.sh

FROM base
CMD ["sh", "app.sh"]
