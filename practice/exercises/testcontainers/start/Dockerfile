FROM python:3.14-alpine
WORKDIR /tests
RUN pip install --no-cache-dir "testcontainers[redis]==4.*"
COPY basket.py test_basket.py ./
CMD ["python", "-m", "unittest", "-v"]
