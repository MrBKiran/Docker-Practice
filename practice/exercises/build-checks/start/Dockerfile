FROM alpine:3.25 as Base
MAINTAINER somebody@example.com
ENV GREETING Hello
ENV DB_PASSWORD=not-a-real-one
WORKDIR app
COPY run.sh .

from Base
CMD sh run.sh
