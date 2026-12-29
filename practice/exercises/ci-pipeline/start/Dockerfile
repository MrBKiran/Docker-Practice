FROM python:3.14-alpine AS base
WORKDIR /app
COPY calculator.py server.py ./

FROM base AS test
COPY test_calculator.py .
RUN python -m unittest -v

FROM base
EXPOSE 8000
USER nobody
CMD ["python", "server.py"]
