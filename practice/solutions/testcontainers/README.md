# Testcontainers

```python file=test_basket.py
import unittest

from testcontainers.redis import RedisContainer

from basket import Basket


class TestBasket(unittest.TestCase):
    def test_adding_twice(self):
        with RedisContainer("redis:8-alpine") as box:
            basket = Basket(box.get_client())
            basket.add("lamp", 2)
            basket.add("lamp", 3)
            self.assertEqual(basket.count("lamp"), 5)


if __name__ == "__main__":
    unittest.main()
```

```python file=basket.py
class Basket:
    """A shopping basket that lives in Redis."""

    def __init__(self, redis):
        self.redis = redis

    def add(self, item, amount):
        self.redis.hincrby("basket", item, amount)

    def count(self, item):
        return int(self.redis.hget("basket", item) or 0)
```

```bash
sh run-tests.sh
```

**What to take away:** a fake that stores values in a dictionary could have had the same bug as the app. Testcontainers also starts a small helper called Ryuk, which clears up when a test run crashes.
