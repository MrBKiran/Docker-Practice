class Basket:
    """A shopping basket that lives in Redis."""

    def __init__(self, redis):
        self.redis = redis

    def add(self, item, amount):
        self.redis.hset("basket", item, amount)

    def count(self, item):
        return int(self.redis.hget("basket", item) or 0)
