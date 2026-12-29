import unittest

from testcontainers.redis import RedisContainer

from basket import Basket


class TestBasket(unittest.TestCase):
    def test_adding_twice(self):
        self.fail("Write this test")


if __name__ == "__main__":
    unittest.main()
