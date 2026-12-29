Tests often replace the database with a fake, and then miss real mistakes. Testcontainers starts a real one in a container for each test run and removes it afterwards.

`basket.py` stores a shopping basket in Redis, and it has a bug. The test in `test_basket.py` isn't finished.

1. Complete `test_basket.py`: start `redis:8-alpine` with `RedisContainer`, add two lamps and then three more, and check that the basket holds five.
2. Run the tests in a container: `sh run-tests.sh`. The test fails, because it found the bug.
3. Repair `basket.py`.

**Done when** the tests pass, and they would still notice the bug.

Docs: [Testcontainers](https://docs.docker.com/testcontainers/), [Getting started with Testcontainers for Python](https://docs.docker.com/guides/testcontainers-python-getting-started/)
